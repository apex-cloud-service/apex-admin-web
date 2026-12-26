/**
 * 低代码平台真实后端浏览器 E2E（gated）
 * ------------------------------------------------------------------
 * 仅当显式设置 REAL_BACKEND_E2E=1 时执行；需要真实运行的 system-service
 * （默认 http://127.0.0.1:18082）与 VITE_API_PROXY_TARGET 指向该服务。
 * 用例通过真实 JWT + 真实 MySQL/Flyway 数据，经浏览器 UI 验证：
 *   1. 页面运行期表达式：visibleWhen 条件显隐与 compute 计算写回
 *   2. 页面列表批量下线/批量发布（真实生命周期接口）
 *   3. 数据模型列表与 DDL 预览（MySQL/PostgreSQL）
 */
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { createHmac } from 'node:crypto'

const REAL_ENABLED = process.env.REAL_BACKEND_E2E === '1'
const BACKEND_BASE = process.env.REAL_BACKEND_BASE_URL || 'http://127.0.0.1:18082'
const JWT_SECRET = process.env.REAL_BACKEND_JWT_SECRET || 'apex-real-browser-e2e-secret-32-bytes-minimum'
const TENANT_ID = process.env.REAL_BACKEND_TENANT_ID || 'default'
const ACCOUNT_ID = Number(process.env.REAL_BACKEND_ACCOUNT_ID || '1')

test.skip(!REAL_ENABLED, '未设置 REAL_BACKEND_E2E=1，跳过真实后端浏览器 E2E')

/** base64url 编码 */
function b64url(input: string): string {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

/** 签发与真实 system-service 兼容的认证中心形态 HS256 access token */
function signAccessToken(): string {
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = b64url(
    JSON.stringify({
      tokenType: 'ACCESS',
      accountId: ACCOUNT_ID,
      tenantId: TENANT_ID,
      username: 'admin',
      sub: 'admin',
      iat: now,
      exp: now + 7200,
    }),
  )
  const signature = createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64')
  return `${header}.${payload}.${signature.replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')}`
}

/** 真实后端请求头 */
function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}`, 'X-Tenant-Id': TENANT_ID }
}

/** 解析统一 Result 并断言成功，返回 data */
async function expectOk<T>(response: { status(): number; json(): Promise<unknown> }, label: string): Promise<T> {
  const body = (await response.json()) as { code: number; msg?: string; data: T }
  expect(response.status(), `${label} HTTP 状态: ${JSON.stringify(body)}`).toBe(200)
  expect(body.code, `${label} 业务码: ${JSON.stringify(body)}`).toBe(0)
  return body.data
}

/** 向浏览器写入真实会话（token + 租户），身份与菜单由真实后端接口加载 */
async function seedRealSession(page: Page, token: string): Promise<void> {
  await page.addInitScript(
    ({ tokenValue, tenant }) => {
      localStorage.setItem('apex.admin.token', tokenValue)
      localStorage.setItem('apex.admin.tenant-id', tenant)
      localStorage.removeItem('apex.admin.identity')
    },
    { tokenValue: token, tenant: TENANT_ID },
  )
}

/** 创建并发布带表达式的表单与页面，返回清理所需 ID */
async function seedExpressionPage(
  request: APIRequestContext,
  token: string,
  suffix: string,
): Promise<{ formId: string; pageId: string; pageCode: string; routePath: string }> {
  const formCode = `real_expr_form_${suffix}`
  const pageCode = `real_expr_page_${suffix}`
  const routePath = `/lowcode/render/${pageCode}`
  const formSchema = {
    title: '真实表达式表单',
    form: [
      { prop: 'type', label: '类型', control: 'input', placeholder: '请输入类型' },
      {
        prop: 'extra',
        label: '补充',
        control: 'input',
        placeholder: '请输入补充',
        visibleWhen: { op: 'eq', left: { field: 'type' }, right: { value: 'show' } },
      },
      {
        prop: 'summary',
        label: '摘要',
        control: 'input',
        placeholder: '请输入摘要',
        compute: { fn: 'concat', args: [{ field: 'type' }, { value: '-' }] },
      },
    ],
  }
  const form = await expectOk<{ id: string }>(
    await request.post(`${BACKEND_BASE}/admin-api/v1/lowcode/forms`, {
      headers: authHeaders(token),
      data: { code: formCode, name: '真实表达式表单', schemaJson: JSON.stringify(formSchema) },
    }),
    '创建表单',
  )
  await expectOk(
    await request.post(`${BACKEND_BASE}/admin-api/v1/lowcode/forms/${form.id}/publish`, {
      headers: authHeaders(token),
    }),
    '发布表单',
  )
  const pageSchema = {
    title: '真实表达式页',
    paginated: false,
    columns: [],
    form: formSchema.form,
    rowActions: [],
  }
  const page = await expectOk<{ id: string }>(
    await request.post(`${BACKEND_BASE}/admin-api/v1/lowcode/pages`, {
      headers: authHeaders(token),
      data: {
        code: pageCode,
        name: '真实表达式页',
        routePath,
        formCode,
        registerMenu: false,
        schemaJson: JSON.stringify(pageSchema),
      },
    }),
    '创建页面',
  )
  await expectOk(
    await request.post(`${BACKEND_BASE}/admin-api/v1/lowcode/pages/${page.id}/publish`, {
      headers: authHeaders(token),
    }),
    '发布页面',
  )
  return { formId: form.id, pageId: page.id, pageCode, routePath }
}

test.describe('低代码平台 · 真实后端浏览器 E2E', () => {
  test('真实登录态加载、运行期表达式、页面批量下线/发布与数据模型 DDL 预览', async ({ page, request }) => {
    const token = signAccessToken()
    const suffix = `${Date.now()}`
    const seeded = await seedExpressionPage(request, token, suffix)
    const modelCode = `real_model_${suffix}`
    const physicalTable = `lc_real_${suffix}`
    const model = await expectOk<{ id: string }>(
      await request.post(`${BACKEND_BASE}/admin-api/v1/lowcode/data-models`, {
        headers: authHeaders(token),
        data: {
          code: modelCode,
          name: '真实数据模型',
          physicalTable,
          fields: [
            { fieldCode: 'name', label: '名称', type: 'string', length: 64, nullable: false, indexed: true, sort: 1 },
          ],
          relations: [
            {
              fieldCode: 'name',
              targetModelCode: 'sys_owner',
              relationType: 'many-to-one',
              targetTable: 'sys_user',
              targetDisplayField: 'nick_name',
            },
          ],
        },
      }),
      '创建数据模型',
    )

    try {
      await seedRealSession(page, token)

      // 1. 真实后端运行期表达式：visibleWhen + compute
      await page.goto(seeded.routePath)
      await page.getByRole('button', { name: '新增', exact: true }).click()
      const typeInput = page.getByPlaceholder('请输入类型')
      await expect(typeInput).toBeVisible()
      await expect(page.getByPlaceholder('请输入补充')).toHaveCount(0)
      await expect(page.getByPlaceholder('请输入摘要')).toHaveValue('-')
      await typeInput.fill('show')
      await expect(page.getByPlaceholder('请输入补充')).toBeVisible()
      await expect(page.getByPlaceholder('请输入摘要')).toHaveValue('show-')

      // 2. 页面列表真实加载与批量下线/批量发布
      await page.goto('/lowcode/page')
      const row = page.locator('tr.el-table__row').filter({ hasText: seeded.pageCode })
      await expect(row).toBeVisible()
      await row.locator('.el-checkbox').click()
      await page.getByTestId('page-batch-unpublish').click()
      await page.locator('.el-message-box__btns .el-button--primary').click()
      await expect(page.getByText('已下线 1 个页面')).toBeVisible()
      await expect(row).toContainText('草稿')

      await row.locator('.el-checkbox').click()
      await page.getByTestId('page-batch-publish').click()
      await page.locator('.el-message-box__btns .el-button--primary').click()
      await expect(page.getByText('已发布 1 个页面')).toBeVisible()

      // 3. 数据模型真实列表与 DDL 预览（MySQL/PostgreSQL）
      await page.goto('/lowcode/data-model')
      const modelRow = page.locator('tr.el-table__row').filter({ hasText: modelCode })
      await expect(modelRow).toBeVisible()
      await modelRow.getByRole('button', { name: 'DDL 预览', exact: true }).click()
      await expect(page.getByTestId('data-model-ddl-mysql')).toHaveValue(
        new RegExp(`CREATE TABLE IF NOT EXISTS \`${physicalTable}\``),
      )
      await expect(page.getByTestId('data-model-ddl-postgresql')).toHaveValue(
        new RegExp(`CREATE TABLE IF NOT EXISTS ${physicalTable} `),
      )
    } finally {
      // 清理真实测试数据（失败不掩盖用例结果）
      await request
        .post(`${BACKEND_BASE}/admin-api/v1/lowcode/pages/${seeded.pageId}/unpublish`, {
          headers: authHeaders(token),
        })
        .catch(() => undefined)
      await request
        .delete(`${BACKEND_BASE}/admin-api/v1/lowcode/pages/${seeded.pageId}`, {
          headers: authHeaders(token),
        })
        .catch(() => undefined)
      await request
        .delete(`${BACKEND_BASE}/admin-api/v1/lowcode/forms/${seeded.formId}`, {
          headers: authHeaders(token),
        })
        .catch(() => undefined)
      await request
        .delete(`${BACKEND_BASE}/admin-api/v1/lowcode/data-models/${model.id}`, {
          headers: authHeaders(token),
        })
        .catch(() => undefined)
    }
  })
})
