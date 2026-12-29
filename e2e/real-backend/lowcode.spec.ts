import { expect, test } from '@playwright/test'
import { apiLogin, expectOk, openWithSession, postOk, uniqueName } from './helpers'

test.describe('低代码平台 · 真实后端', () => {
  test('真实登录态运行期表达式、页面发布/下线与数据模型 DDL', async ({ page, request }) => {
    const session = await apiLogin(request)
    const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`
    const formCode = `e2e_form_${suffix}`
    const pageCode = `e2e_page_${suffix}`
    const routePath = `/lowcode/render/${pageCode}`
    const formSchema = {
      title: 'E2E 表达式表单',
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
    const form = await postOk<{ id: number }>(request, session.headers, '/admin-api/v1/lowcode/forms', {
      code: formCode,
      name: 'E2E 表单',
      schemaJson: JSON.stringify(formSchema),
    })
    await postOk(request, session.headers, `/admin-api/v1/lowcode/forms/${form.id}/publish`)
    const pageSchema = { title: 'E2E 页面', paginated: false, columns: [], form: formSchema.form, rowActions: [] }
    const pageRow = await postOk<{ id: number }>(request, session.headers, '/admin-api/v1/lowcode/pages', {
      code: pageCode,
      name: 'E2E 页面',
      routePath,
      formCode,
      registerMenu: false,
      schemaJson: JSON.stringify(pageSchema),
    })
    await postOk(request, session.headers, `/admin-api/v1/lowcode/pages/${pageRow.id}/publish`)

    const modelCode = uniqueName('model')
    const physicalTable = `lc_e2e_${suffix}`.slice(0, 60)
    const model = await postOk<{ id: number }>(request, session.headers, '/admin-api/v1/lowcode/data-models', {
      code: modelCode,
      name: 'E2E 数据模型',
      physicalTable,
      fields: [
        { fieldCode: 'name', label: '名称', type: 'string', length: 64, nullable: false, indexed: true, sort: 1 },
      ],
      relations: [],
    })

    try {
      await openWithSession(page, session, routePath)
      await page.getByRole('button', { name: '新增', exact: true }).click()
      const typeInput = page.getByPlaceholder('请输入类型')
      await expect(typeInput).toBeVisible()
      await expect(page.getByPlaceholder('请输入补充')).toHaveCount(0)
      await expect(page.getByPlaceholder('请输入摘要')).toHaveValue('-')
      await typeInput.fill('show')
      await expect(page.getByPlaceholder('请输入补充')).toBeVisible()
      await expect(page.getByPlaceholder('请输入摘要')).toHaveValue('show-')

      await page.goto('/lowcode/page')
      const row = page.locator('tr.el-table__row').filter({ hasText: pageCode })
      await expect(row).toBeVisible()
      await row.locator('.el-checkbox').click()
      await page.getByTestId('page-batch-unpublish').click()
      await page.locator('.el-message-box__btns .el-button--primary').click()
      await expect(page.getByText('已下线 1 个页面')).toBeVisible()
      await row.locator('.el-checkbox').click()
      await page.getByTestId('page-batch-publish').click()
      await page.locator('.el-message-box__btns .el-button--primary').click()
      await expect(page.getByText('已发布 1 个页面')).toBeVisible()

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
      await expectOk(
        await request.post(`/admin-api/v1/lowcode/pages/${pageRow.id}/unpublish`, { headers: session.headers }),
        'cleanup unpublish',
      ).catch(() => undefined)
      await request
        .delete(`/admin-api/v1/lowcode/pages/${pageRow.id}`, { headers: session.headers })
        .catch(() => undefined)
      await request
        .delete(`/admin-api/v1/lowcode/forms/${form.id}`, { headers: session.headers })
        .catch(() => undefined)
      await request
        .delete(`/admin-api/v1/lowcode/data-models/${model.id}`, { headers: session.headers })
        .catch(() => undefined)
    }
  })
})
