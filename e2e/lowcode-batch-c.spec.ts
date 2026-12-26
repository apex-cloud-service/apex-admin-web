/**
 * 低代码平台 E2E（C 边界项 + C5 前端 + D 数据模型）
 * ------------------------------------------------------------------
 * 全部后端接口经 page.route 打桩，覆盖：
 *   1. 页面列表多选批量删除：勾选全部行 → 仅删除草稿行，跳过非草稿并在确认框提示，完成后刷新列表
 *   2. 数据模型设计器：列表渲染、DDL 预览弹窗（MySQL/PostgreSQL）、导出 JSON 预览
 *   3. 表单设计器字段属性面板：栅格 span、i18n 键与可见条件表达式 JSON（合法写入 schemaJson，非法提示错误）
 *   4. 已发布页面运行期表达式：visibleWhen 条件显隐 + compute 计算写回
 */
import { expect, test } from '@playwright/test'
import { loginViaForm, mockBackend, ok } from './helpers'

/** 低代码页面管理菜单夹具 */
const MENUS_LOWCODE_PAGE = [
  {
    id: 7225,
    parentId: 0,
    menuName: '低代码平台',
    menuType: 0,
    path: '/lowcode',
    icon: 'Grid',
    visible: 1,
    status: 1,
    children: [
      {
        id: 7227,
        parentId: 7225,
        menuName: '页面管理',
        menuType: 1,
        path: 'page',
        component: 'lowcode/page/index',
        perms: 'lowcode:page:read',
        visible: 1,
        status: 1,
        children: [],
      },
      {
        id: 7228,
        parentId: 7225,
        menuName: '表单设计器',
        menuType: 1,
        path: 'form-designer',
        component: 'lowcode/form-designer/index',
        perms: 'lowcode:form:update',
        visible: 1,
        status: 1,
        children: [],
      },
    ],
  },
]

/** 低代码权限码（含批量删除 lowcode:page:delete） */
const LOWCODE_PERMISSIONS = [
  'lowcode:form:read',
  'lowcode:form:create',
  'lowcode:form:update',
  'lowcode:form:delete',
  'lowcode:form:publish',
  'lowcode:page:read',
  'lowcode:page:create',
  'lowcode:page:update',
  'lowcode:page:delete',
  'lowcode:page:publish',
].map((code, idx) => ({ id: idx + 1, code, name: code }))

/** 覆盖权限接口，返回低代码完整权限码 */
async function mockLowCodePermissions(page: Parameters<typeof mockBackend>[0]): Promise<void> {
  await page.route(/\/api\/v1\/auth\/permissions\/my/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: ok(LOWCODE_PERMISSIONS) }),
  )
}

/** 页面元数据夹具：1/3 为草稿，2 为已发布 */
const PAGES = [
  {
    id: 1,
    tenantId: 'default',
    code: 'draft_page_a',
    name: '草稿页 A',
    schemaJson: '{"title":"草稿页 A","columns":[],"form":[]}',
    version: 1,
    lockVersion: 1,
    status: 0,
    createTime: '2026-12-18 09:00:00',
    updateTime: '2026-12-18 09:00:00',
  },
  {
    id: 2,
    tenantId: 'default',
    code: 'published_page_b',
    name: '已发布页 B',
    schemaJson: '{"title":"已发布页 B","columns":[],"form":[]}',
    version: 2,
    lockVersion: 2,
    status: 1,
    createTime: '2026-12-18 09:10:00',
    updateTime: '2026-12-18 09:10:00',
  },
  {
    id: 3,
    tenantId: 'default',
    code: 'draft_page_c',
    name: '草稿页 C',
    schemaJson: '{"title":"草稿页 C","columns":[],"form":[]}',
    version: 1,
    lockVersion: 1,
    status: 0,
    createTime: '2026-12-18 09:20:00',
    updateTime: '2026-12-18 09:20:00',
  },
]

/** 数据模型夹具 */
const DATA_MODEL = {
  id: 1,
  tenantId: 'default',
  code: 'customer',
  name: '客户',
  physicalTable: 'lc_customer',
  description: '客户主数据',
  status: 0,
  version: 1,
  lockVersion: 3,
  fields: [{ fieldCode: 'name', label: '姓名', type: 'string', length: 64, nullable: false, indexed: true, sort: 0 }],
  relations: [{ fieldCode: 'owner_id', targetModelCode: 'user', relationType: 'many-to-one' }],
  createTime: '2026-12-18 09:00:00',
  updateTime: '2026-12-18 09:00:00',
}

/** 已发布页面夹具：运行期表达式（visibleWhen + compute） */
const EXPRESSION_PAGE_DTO = {
  id: 31,
  tenantId: 'default',
  code: 'expr_page',
  name: '表达式页',
  schemaJson: JSON.stringify({
    title: '表达式页',
    paginated: false,
    columns: [],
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
    rowActions: [],
  }),
  version: 1,
  releaseVersion: 1,
  status: 1,
}

test.describe('低代码平台 · 页面列表多选批量删除', () => {
  test('勾选全部行后已发布页面先下线再删除，草稿直接删除并刷新列表', async ({ page }) => {
    await mockBackend(page, { menus: MENUS_LOWCODE_PAGE })
    await mockLowCodePermissions(page)

    let listCalls = 0
    const deletedIds: string[] = []
    const unpublishedIds: string[] = []
    await page.route(/\/admin-api\/v1\/lowcode\/pages(\?.*)?$/, (route) => {
      listCalls++
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ list: PAGES, total: PAGES.length, pageNum: 1, pageSize: 20, pages: 1 }),
      })
    })
    await page.route(/\/admin-api\/v1\/lowcode\/pages\/\d+\/unpublish$/, (route) => {
      const id =
        route
          .request()
          .url()
          .match(/\/pages\/(\d+)\/unpublish$/)?.[1] ?? ''
      unpublishedIds.push(id)
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(PAGES[1]) })
    })
    await page.route(/\/admin-api\/v1\/lowcode\/pages\/\d+$/, (route) => {
      if (route.request().method() === 'DELETE') {
        const id =
          route
            .request()
            .url()
            .match(/\/pages\/(\d+)$/)?.[1] ?? ''
        deletedIds.push(id)
        return route.fulfill({ status: 200, contentType: 'application/json', body: ok(null) })
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(PAGES[0]) })
    })

    await loginViaForm(page)
    await page.goto('/lowcode/page')

    await expect(page.getByRole('cell', { name: 'draft_page_a' })).toBeVisible()
    await expect(page.getByRole('cell', { name: 'published_page_b' })).toBeVisible()

    // 批量删除按钮初始禁用（未勾选）
    const batchDelete = page.getByTestId('page-batch-delete')
    await expect(batchDelete).toBeVisible()
    await expect(batchDelete).toBeDisabled()

    // 勾选表头全选（3 行：2 草稿 + 1 已发布）
    await page.locator('.el-table__header-wrapper .el-checkbox').first().click()
    await expect(batchDelete).toBeEnabled()

    const beforeDelete = listCalls
    await batchDelete.click()

    // 确认弹窗提示已发布页面将先下线再删除
    const messageBox = page.locator('.el-message-box')
    await expect(messageBox).toContainText('3 个页面')
    await expect(messageBox).toContainText('1 个已发布页面将先下线再删除')
    await messageBox.locator('.el-message-box__btns .el-button--primary').click()

    await expect.poll(() => unpublishedIds).toEqual(['2'])
    await expect.poll(() => deletedIds).toEqual(['1', '2', '3'])
    await expect(page.getByText('已删除 3 个页面')).toBeVisible()
    await expect.poll(() => listCalls).toBeGreaterThan(beforeDelete)
  })
})

test.describe('低代码平台 · 数据模型设计器', () => {
  test('列表渲染、DDL 预览（MySQL/PostgreSQL）与导出 JSON 预览', async ({ page }) => {
    await mockBackend(page)
    await mockLowCodePermissions(page)

    await page.route(/\/admin-api\/v1\/lowcode\/data-models(\?.*)?$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ records: [DATA_MODEL], total: 1, pageNum: 1, pageSize: 10, pages: 1 }),
      }),
    )
    await page.route(/\/admin-api\/v1\/lowcode\/data-models\/1\/ddl-preview$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({
          mysql: 'CREATE TABLE `lc_customer` (\n  `name` VARCHAR(64) NOT NULL\n);',
          postgresql: 'CREATE TABLE "lc_customer" (\n  "name" VARCHAR(64) NOT NULL\n);',
        }),
      }),
    )
    await page.route(/\/admin-api\/v1\/lowcode\/data-models\/export$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ models: [DATA_MODEL] }),
      }),
    )

    await loginViaForm(page)
    await page.goto('/lowcode/data-model')

    await expect(page.getByRole('cell', { name: 'customer', exact: true })).toBeVisible()
    await expect(page.getByRole('cell', { name: 'lc_customer', exact: true })).toBeVisible()

    // DDL 预览弹窗：MySQL 与 PostgreSQL 两个文本域
    const row = page.locator('tr.el-table__row').filter({ hasText: 'customer' })
    await row.getByRole('button', { name: 'DDL 预览', exact: true }).click()
    await expect(page.getByTestId('data-model-ddl-mysql')).toHaveValue(/CREATE TABLE `lc_customer`/)
    await expect(page.getByTestId('data-model-ddl-postgresql')).toHaveValue(/CREATE TABLE "lc_customer"/)

    // 关闭 DDL 弹窗后打开导出 JSON 预览
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: '导出 JSON', exact: true }).click()
    const exportJson = page.getByTestId('data-model-export-json')
    await expect(exportJson).toBeVisible()
    await expect(exportJson).toHaveValue(/"models"/)
    await expect(exportJson).toHaveValue(/"physicalTable": "lc_customer"/)
  })
})

test.describe('低代码平台 · 表单设计器字段属性面板', () => {
  test('配置栅格 span、i18n 键与可见条件表达式并写入 schemaJson', async ({ page }) => {
    await mockBackend(page, { menus: MENUS_LOWCODE_PAGE })
    await mockLowCodePermissions(page)

    await loginViaForm(page)
    await page.goto('/lowcode/form-designer')

    await page.getByPlaceholder('如 customer_form').fill('expr_form')
    await page.getByPlaceholder('如 客户信息').fill('表达式表单')

    // 添加字段并选中
    await page.getByTestId('form-palette-input').click()
    await page.getByTestId('form-field-item-0').click()

    // 栅格列宽
    await page.getByTestId('form-field-span').fill('12')
    // i18n 键
    await page.getByTestId('form-field-label-key').fill('form.expr.label')
    await page.getByTestId('form-field-placeholder-key').fill('form.expr.placeholder')

    // 非法 JSON → 提示错误且不写入 schemaJson
    const visibleWhen = page.getByTestId('form-field-visible-when')
    await visibleWhen.fill('{bad json')
    await expect(page.getByTestId('form-field-visible-when-error')).toContainText('JSON 解析失败')
    const schemaEditor = page.getByTestId('form-designer-schema')
    await expect(schemaEditor).not.toHaveValue(/"visibleWhen"/)

    // 合法表达式 → 写入 schemaJson
    await visibleWhen.fill('{"op":"eq","left":{"field":"status"},"right":{"value":1}}')
    await expect(page.getByTestId('form-field-visible-when-error')).toHaveCount(0)
    await expect
      .poll(async () => {
        try {
          return JSON.parse(await schemaEditor.inputValue()).form?.[0]?.visibleWhen ?? null
        } catch {
          return null
        }
      })
      .toEqual({ op: 'eq', left: { field: 'status' }, right: { value: 1 } })
    const savedSchema = JSON.parse(await schemaEditor.inputValue()) as {
      form: Array<{ span?: number; labelKey?: string; placeholderKey?: string }>
    }
    expect(savedSchema.form[0].span).toBe(12)
    expect(savedSchema.form[0].labelKey).toBe('form.expr.label')
    expect(savedSchema.form[0].placeholderKey).toBe('form.expr.placeholder')
  })
})

test.describe('低代码平台 · 运行期表达式', () => {
  test('visibleWhen 条件显隐与 compute 计算写回', async ({ page }) => {
    await mockBackend(page)
    await mockLowCodePermissions(page)

    await page.route(/\/admin-api\/v1\/lowcode\/pages\/published$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok([
          {
            code: 'expr_page',
            name: '表达式页',
            routePath: '/lowcode/render/expr_page',
            perms: 'lowcode:page:read',
            releaseVersion: 1,
          },
        ]),
      }),
    )
    await page.route(/\/admin-api\/v1\/lowcode\/pages\/by-code\/expr_page$/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: ok(EXPRESSION_PAGE_DTO) }),
    )

    await loginViaForm(page)
    await page.goto('/lowcode/render/expr_page')

    await page.getByRole('button', { name: '新增', exact: true }).click()

    const typeInput = page.getByPlaceholder('请输入类型')
    await expect(typeInput).toBeVisible()
    // visibleWhen 初始为假 → 补充字段隐藏
    await expect(page.getByPlaceholder('请输入补充')).toHaveCount(0)
    // compute 初始写回（type 为空 → "-"）
    await expect(page.getByPlaceholder('请输入摘要')).toHaveValue('-')

    // 输入触发 visibleWhen 为真 → 补充字段显示，compute 同步写回
    await typeInput.fill('show')
    await expect(page.getByPlaceholder('请输入补充')).toBeVisible()
    await expect(page.getByPlaceholder('请输入摘要')).toHaveValue('show-')
  })
})
