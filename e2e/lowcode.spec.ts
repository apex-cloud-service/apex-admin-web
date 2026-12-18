/**
 * 低代码平台 E2E（FE-038）
 * ------------------------------------------------------------------
 * 覆盖低代码元数据管理与只读渲染链路（后端接口全部经 page.route 打桩）：
 *   · 表单列表：列与状态标签渲染、草稿发布 / 已发布下线并刷新列表
 *   · 表单设计器：按 ?id= 加载、schema 实时解析预览、保存提交 PUT、非法 JSON 告警
 *   · 已发布页面：按 routePath 动态注册路由，直达后只读预览渲染且不请求业务数据
 *
 * 权限说明：mockBackend 默认只返回 system:user:list 非空权限列表，
 * v-permission 会移除低代码行操作按钮；本用例在 mockBackend 之后覆盖
 * /api/v1/auth/permissions/my 返回完整低代码权限码。
 */
import { expect, test } from '@playwright/test'
import { loginViaForm, mockBackend, ok } from './helpers'

/** V94 低代码菜单夹具（目录 + 四个子菜单，component 与 VIEW_REGISTRY 一致） */
const MENUS_LOWCODE = [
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
        id: 7226, parentId: 7225, menuName: '表单管理', menuType: 1, path: 'form',
        component: 'lowcode/form/index', perms: 'lowcode:form:read', visible: 1, status: 1, children: [],
      },
      {
        id: 7227, parentId: 7225, menuName: '页面管理', menuType: 1, path: 'page',
        component: 'lowcode/page/index', perms: 'lowcode:page:read', visible: 1, status: 1, children: [],
      },
      {
        id: 7228, parentId: 7225, menuName: '表单设计器', menuType: 1, path: 'form-designer',
        component: 'lowcode/form-designer/index', perms: 'lowcode:form:update', visible: 1, status: 1, children: [],
      },
      {
        id: 7229, parentId: 7225, menuName: '页面设计器', menuType: 1, path: 'page-designer',
        component: 'lowcode/page-designer/index', perms: 'lowcode:page:update', visible: 1, status: 1, children: [],
      },
    ],
  },
]

/** 低代码全量权限码（覆盖 rowActions 与工具栏按钮的 v-permission） */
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

/** 表单 schemaJson 原文（字段预览用） */
const FORM_SCHEMA_JSON = JSON.stringify({
  title: '客户信息',
  form: [
    { prop: 'name', label: '姓名', control: 'input', rules: [{ required: true, message: '请输入姓名' }] },
    { prop: 'level', label: '等级', control: 'select', options: [{ value: 'A', label: 'A 级' }] },
  ],
})

/** 表单元数据夹具：1=已发布，2=草稿 */
const FORMS = [
  {
    id: 1, tenantId: 'default', code: 'customer_form', name: '客户信息',
    schemaJson: FORM_SCHEMA_JSON, version: 2, status: 1, description: '客户主数据',
    createTime: '2026-12-18 09:00:00', updateTime: '2026-12-18 10:00:00',
  },
  {
    id: 2, tenantId: 'default', code: 'draft_form', name: '草稿表单',
    schemaJson: '{"title":"草稿","form":[]}', version: 1, status: 0, description: '',
    createTime: '2026-12-18 09:30:00', updateTime: '2026-12-18 09:30:00',
  },
]

/** 已发布页面元数据（routePath 决定动态路由路径） */
const PUBLISHED_PAGE = {
  id: 11, tenantId: 'default', code: 'customer_page', name: '客户列表',
  routePath: '/lowcode/render/customer_page', icon: 'User', perms: 'lowcode:page:read',
  schemaJson: JSON.stringify({
    title: '客户列表',
    paginated: true,
    columns: [
      { prop: 'name', label: '姓名' },
      { prop: 'status', label: '状态', format: 'status' },
    ],
    form: [{ prop: 'name', label: '姓名', control: 'input' }],
    statusMap: [
      { value: 1, label: '正常', type: 'success' },
      { value: 0, label: '停用', type: 'info' },
    ],
  }),
  status: 1, description: '客户只读列表',
  createTime: '2026-12-18 09:00:00', updateTime: '2026-12-18 10:00:00',
}

/** 在 mockBackend 之后覆盖权限接口，返回低代码完整权限码 */
async function mockLowCodePermissions(page: Parameters<typeof mockBackend>[0]): Promise<void> {
  await page.route(/\/api\/v1\/auth\/permissions\/my/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: ok(LOWCODE_PERMISSIONS) }),
  )
}

test.describe('低代码平台 · 表单管理', () => {
  test('渲染列与状态标签，草稿可发布、已发布可下线并刷新列表', async ({ page }) => {
    await mockBackend(page, { menus: MENUS_LOWCODE })
    await mockLowCodePermissions(page)

    let listCalls = 0
    const calls: string[] = []
    // 同一 URL 多 method 合并分流：GET 列表 / POST 新增
    await page.route(/\/admin-api\/v1\/lowcode\/forms(\?.*)?$/, (route) => {
      const method = route.request().method()
      if (method === 'POST') {
        calls.push('POST /forms')
        return route.fulfill({ status: 200, contentType: 'application/json', body: ok(FORMS[1]) })
      }
      listCalls++
      calls.push('GET /forms')
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ list: FORMS, total: FORMS.length, pageNum: 1, pageSize: 20, pages: 1 }),
      })
    })
    // 发布 / 下线：路径独立于列表与详情正则
    await page.route(/\/admin-api\/v1\/lowcode\/forms\/\d+\/(publish|unpublish)$/, (route) => {
      const url = route.request().url()
      calls.push(url.includes('/publish') ? 'POST /forms/2/publish' : 'POST /forms/1/unpublish')
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(FORMS[0]) })
    })

    await loginViaForm(page)
    await page.goto('/lowcode/form')

    // 列数据与状态标签
    await expect(page.getByRole('cell', { name: 'customer_form' })).toBeVisible()
    await expect(page.getByRole('cell', { name: '客户主数据' })).toBeVisible()
    const statusTags = page.locator('.el-table__body .el-tag__content')
    await expect(statusTags.filter({ hasText: /^已发布$/ })).toBeVisible()
    await expect(statusTags.filter({ hasText: /^草稿$/ })).toBeVisible()

    // 草稿行（id=2）显示「发布」，点击后调用 publish 并刷新列表
    const draftRow = page.locator('tr.el-table__row').filter({ hasText: 'draft_form' })
    await expect(draftRow.getByRole('button', { name: '发布', exact: true })).toBeVisible()
    // 已发布行（id=1）隐藏「发布」、显示「下线」
    const publishedRow = page.locator('tr.el-table__row').filter({ hasText: 'customer_form' })
    await expect(publishedRow.getByRole('button', { name: '发布', exact: true })).toHaveCount(0)
    await expect(publishedRow.getByRole('button', { name: '下线', exact: true })).toBeVisible()

    const beforePublish = listCalls
    await draftRow.getByRole('button', { name: '发布', exact: true }).click()
    await expect.poll(() => calls.includes('POST /forms/2/publish')).toBe(true)
    await expect(page.getByText('表单已发布')).toBeVisible()
    // 发布成功后触发列表刷新
    await expect.poll(() => listCalls).toBeGreaterThan(beforePublish)

    await publishedRow.getByRole('button', { name: '下线', exact: true }).click()
    await expect.poll(() => calls.includes('POST /forms/1/unpublish')).toBe(true)
    await expect(page.getByText('表单已下线')).toBeVisible()
  })

  test('点击「设计」跳转到表单设计器并按 id 加载', async ({ page }) => {
    await mockBackend(page, { menus: MENUS_LOWCODE })
    await mockLowCodePermissions(page)
    await page.route(/\/admin-api\/v1\/lowcode\/forms(\?.*)?$/, (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: ok(FORMS[0]) })
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ list: FORMS, total: FORMS.length, pageNum: 1, pageSize: 20, pages: 1 }),
      })
    })
    await page.route(/\/admin-api\/v1\/lowcode\/forms\/\d+(\?.*)?$/, (route) => {
      const id = route.request().url().match(/\/forms\/(\d+)/)?.[1]
      const hit = FORMS.find((f) => String(f.id) === id) ?? FORMS[0]
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(hit) })
    })

    await loginViaForm(page)
    await page.goto('/lowcode/form')

    const row = page.locator('tr.el-table__row').filter({ hasText: 'customer_form' })
    await row.getByRole('button', { name: '设计', exact: true }).click()

    await expect(page).toHaveURL(/\/lowcode\/form-designer\?id=1$/)
    await expect(page.getByTestId('form-designer-schema')).toBeVisible()
    await expect(page.getByText('客户信息（2 个字段）')).toBeVisible()
    await expect(page.getByText('已发布', { exact: true })).toBeVisible()
  })
})

test.describe('低代码平台 · 表单设计器', () => {
  test('按 ?id= 加载元数据、实时解析预览，保存提交 PUT 并提示成功', async ({ page }) => {
    await mockBackend(page, { menus: MENUS_LOWCODE })
    await mockLowCodePermissions(page)
    let savedPayload: Record<string, unknown> | null = null
    await page.route(/\/admin-api\/v1\/lowcode\/forms(\?.*)?$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ list: FORMS, total: FORMS.length, pageNum: 1, pageSize: 100, pages: 1 }),
      }),
    )
    await page.route(/\/admin-api\/v1\/lowcode\/forms\/\d+(\?.*)?$/, (route) => {
      if (route.request().method() === 'PUT') {
        savedPayload = route.request().postDataJSON() as Record<string, unknown>
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: ok({ ...FORMS[0], name: String(savedPayload?.name ?? FORMS[0].name), version: 3 }),
        })
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(FORMS[0]) })
    })

    await loginViaForm(page)
    await page.goto('/lowcode/form-designer?id=1')

    // 加载后回填并展示 schema 解析摘要（字段 + 必填标记）
    const schemaEditor = page.getByTestId('form-designer-schema')
    await expect(schemaEditor).toBeVisible()
    await expect(page.getByText('客户信息（2 个字段）')).toBeVisible()
    await expect(page.getByText('姓名', { exact: true })).toBeVisible()
    await expect(page.getByText('必填', { exact: true })).toBeVisible()
    // 已有表单编码不可再编辑
    await expect(page.getByPlaceholder('如 customer_form')).toBeDisabled()

    // 修改名称并保存
    await page.getByPlaceholder('如 客户信息').fill('客户信息V2')
    await page.getByRole('button', { name: '保存', exact: true }).click()
    await expect.poll(() => savedPayload).not.toBeNull()
    expect(savedPayload).toMatchObject({
      code: 'customer_form',
      name: '客户信息V2',
      description: '客户主数据',
    })
    await expect(page.getByText('表单已保存')).toBeVisible()
    await expect(page.locator('.form-designer__title')).toContainText('客户信息V2')

    // 填入非法 JSON → 展示解析错误告警，不展示字段预览
    await schemaEditor.fill('{bad json')
    const parseError = page.getByTestId('form-designer-parse-error')
    await expect(parseError).toBeVisible()
    await expect(parseError).toContainText('schemaJson 不是合法 JSON')
    await expect(page.getByText('客户信息V2（2 个字段）')).toHaveCount(0)
  })
})

test.describe('低代码平台 · 已发布页面渲染', () => {
  test('按 routePath 动态注册路由，直达后只读预览渲染且不请求业务数据', async ({ page }) => {
    await mockBackend(page, { menus: MENUS_LOWCODE })
    await mockLowCodePermissions(page)
    const lowcodeRequests: string[] = []
    await page.route(/\/admin-api\/v1\/lowcode\/pages\/published$/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: ok([PUBLISHED_PAGE]) }),
    )
    await page.route(/\/admin-api\/v1\/lowcode\/pages\/by-code\/customer_page$/, (route) => {
      lowcodeRequests.push(route.request().url())
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(PUBLISHED_PAGE) })
    })
    // 捕获其余低代码接口调用（页面管理列表等不应被渲染页触发）
    await page.route(/\/admin-api\/v1\/lowcode\/pages(\?.*)?$/, (route) => {
      lowcodeRequests.push(route.request().url())
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ list: [PUBLISHED_PAGE], total: 1, pageNum: 1, pageSize: 20, pages: 1 }),
      })
    })

    await loginViaForm(page)
    // 整页直达：守卫重新加载身份并注册动态路由（含已发布页面 routePath）
    await page.goto('/lowcode/render/customer_page')

    // 预览提示条 + SchemaPage 渲染出的列头
    await expect(page.getByText('预览模式：仅渲染页面结构与表单校验，不加载业务数据')).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '姓名' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '状态' })).toBeVisible()
    // 预览不加载业务数据：表格为空态，且仅 by-code 元数据接口被调用
    await expect(page.getByText('暂无数据')).toBeVisible()
    expect(lowcodeRequests).toHaveLength(1)
    expect(lowcodeRequests[0]).toContain('/pages/by-code/customer_page')
  })

  test('侧边栏低代码目录展开后可直接进入表单管理', async ({ page }) => {
    await mockBackend(page, { menus: MENUS_LOWCODE })
    await mockLowCodePermissions(page)
    await page.route(/\/admin-api\/v1\/lowcode\/forms(\?.*)?$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ list: [], total: 0, pageNum: 1, pageSize: 20, pages: 0 }),
      }),
    )

    await loginViaForm(page)
    await expect(page.getByText('低代码平台').first()).toBeVisible()
    await page.getByText('低代码平台').first().click()
    const menuItem = page.getByRole('menuitem', { name: '表单管理' })
    await expect(menuItem).toBeVisible()
    await menuItem.click()
    await expect(page).toHaveURL(/\/lowcode\/form$/)
    await expect(page.locator('.el-breadcrumb')).toContainText('表单管理')
  })
})
