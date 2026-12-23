/**
 * 标准列表页渲染器 E2E（FE-034）
 * ------------------------------------------------------------------
 * 覆盖 `system/config`（全量列表）与 `knowledge/space`（分页 + 搜索）
 * 这两个由 schema + ProPage 迁移的页面，验证渲染器在真实浏览器中：
 *   · 正确渲染列与状态标签
 *   · 搜索/重置触发正确请求参数
 *   · 新增弹窗打开、校验拦截、提交成功
 *   · 删除确认与取消
 *   · 分页参数映射（page/size ↔ pageNum/pageSize）
 *
 * 与既有 E2E 一致：后端接口全部经 page.route 打桩，不依赖真实服务。
 */
import { expect, test } from '@playwright/test'
import { MENUS, loginViaForm, mockBackend } from './helpers'

/** 参数配置页菜单夹具（component 需与 VIEW_REGISTRY 一致） */
const MENUS_WITH_CONFIG = [
  {
    id: 1,
    parentId: 0,
    menuName: '系统管理',
    menuType: 0,
    path: '/system',
    icon: 'Setting',
    visible: 1,
    status: 1,
    children: [
      {
        id: 12,
        parentId: 1,
        menuName: '参数配置',
        menuType: 1,
        path: 'config',
        component: 'system/config/index',
        perms: 'system:config:list',
        visible: 1,
        status: 1,
        children: [],
      },
    ],
  },
]

/** 知识空间页菜单夹具 */
const MENUS_WITH_SPACE = [
  {
    id: 3,
    parentId: 0,
    menuName: '知识库',
    menuType: 0,
    path: '/knowledge',
    icon: 'Reading',
    visible: 1,
    status: 1,
    children: [
      {
        id: 31,
        parentId: 3,
        menuName: '知识空间',
        menuType: 1,
        path: 'space',
        component: 'knowledge/space/index',
        perms: 'kb:space:list',
        visible: 1,
        status: 1,
        children: [],
      },
    ],
  },
]

/** 后端 Result 包装 */
function ok(data: unknown): string {
  return JSON.stringify({ code: 0, msg: 'ok', data, traceId: 'e2e' })
}

test.describe('ProPage 渲染器 · 参数配置（全量列表）', () => {
  test('渲染列与状态标签，新增弹窗校验拦截空提交', async ({ page }) => {
    const configs = [
      { id: 1, configName: '系统名称', configKey: 'apex.system.name', configValue: 'Apex', status: 1, remark: 'x' },
      { id: 2, configName: '旧参数', configKey: 'apex.legacy', configValue: 'v', status: 0, remark: '' },
    ]
    await mockBackend(page, { menus: MENUS_WITH_CONFIG })
    // 同一 handler 按方法分流：Playwright 后注册的 route 优先，
    // 若先注册列表 route 再注册 POST route，后者会连 GET 一起接管，
    // 导致列表拿不到数据。故合并为一个按 method 分流的处理器。
    let created = false
    await page.route(/\/admin-api\/v1\/configs(\?.*)?$/, (route) => {
      if (route.request().method() === 'POST') {
        created = true
        return route.fulfill({ status: 200, contentType: 'application/json', body: ok(null) })
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(configs) })
    })

    await loginViaForm(page)
    await page.goto('/system/config')

    // 列与数据
    await expect(page.getByRole('cell', { name: '系统名称' })).toBeVisible()
    await expect(page.getByRole('cell', { name: 'apex.system.name' })).toBeVisible()
    // 状态标签按 schema.statusMap 渲染：1=正常 / 0=停用。
    // 行内同时存在「停用/启用」toggle 操作按钮（schema rowActions），因此
    // 定位状态标签必须限定 .el-tag__content，避免 strict mode 命中两个元素。
    const table = page.getByRole('table')
    const statusTags = table.locator('.el-tag__content')
    await expect(statusTags.filter({ hasText: /^正常$/ })).toBeVisible()
    await expect(statusTags.filter({ hasText: /^停用$/ })).toBeVisible()

    // 新增 → 直接保存 → 必填校验应拦截（create 未被调用）
    await page.getByRole('button', { name: '新增' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: '保存' }).click()
    await expect(page.getByText('请输入参数名称')).toBeVisible()
    expect(created).toBe(false)

    // 填写后提交成功
    // 说明：Element Plus 的 el-form-item 用 aria-labelledby 而非 label[for]，getByLabel 无法定位；
    //       输入框 placeholder 来自 schema 的 form[].placeholder（config 页配置为「参数名称」等），
    //       未配置时才回退为「请输入<label>」。
    await dialog.getByPlaceholder('参数名称', { exact: true }).fill('新参数')
    await dialog.getByPlaceholder('如 apex.system.name').fill('apex.new.key')
    await dialog.getByPlaceholder('参数键值', { exact: true }).fill('123')
    await dialog.getByRole('button', { name: '保存' }).click()
    await expect.poll(() => created).toBe(true)
  })

  test('删除需二次确认，取消不发起请求', async ({ page }) => {
    const configs = [{ id: 9, configName: '待删', configKey: 'k', configValue: 'v', status: 1, remark: '' }]
    await mockBackend(page, { menus: MENUS_WITH_CONFIG })
    await page.route(/\/admin-api\/v1\/configs(\?.*)?$/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: ok(configs) }),
    )
    let deleted = false
    await page.route(/\/admin-api\/v1\/configs\/\d+$/, (route) => {
      if (route.request().method() === 'DELETE') deleted = true
      return route.fulfill({ status: 200, contentType: 'application/json', body: ok(null) })
    })

    await loginViaForm(page)
    await page.goto('/system/config')
    await page.getByRole('button', { name: '删除' }).click()
    await expect(page.getByText('确认删除该项？此操作不可撤销。')).toBeVisible()
    await page.getByRole('button', { name: '取消' }).click()
    expect(deleted).toBe(false)
  })
})

test.describe('ProPage 渲染器 · 知识空间（分页 + 搜索）', () => {
  test('首屏按 pageNum/pageSize 请求，并映射为后端 page/size', async ({ page }) => {
    let captured = ''
    await mockBackend(page, { menus: MENUS_WITH_SPACE })
    await page.route(/\/admin-api\/v1\/kb\/spaces(\?.*)?$/, (route) => {
      captured = route.request().url()
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({
          list: [{ id: 1, name: '默认空间', description: 'd', status: 1, updateTime: '2026-11-29 10:00:00' }],
          total: 1,
        }),
      })
    })

    await loginViaForm(page)
    await page.goto('/knowledge/space')
    await expect(page.getByRole('cell', { name: '默认空间' })).toBeVisible()

    // 渲染器内部 pageNum/pageSize=1/20，经 mapPageParams 转为 page/size
    expect(captured).toContain('page=1')
    expect(captured).toContain('size=20')
  })

  test('搜索关键字与重置都回到第一页并携带 keyword', async ({ page }) => {
    const urls: string[] = []
    await mockBackend(page, { menus: MENUS_WITH_SPACE })
    await page.route(/\/admin-api\/v1\/kb\/spaces(\?.*)?$/, (route) => {
      urls.push(route.request().url())
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ list: [], total: 0 }),
      })
    })

    await loginViaForm(page)
    await page.goto('/knowledge/space')
    await page.getByPlaceholder('按名称模糊查询').fill('测试')
    await page.getByRole('button', { name: '查询' }).click()

    // 竞态修正：原先 poll「任一 url 含 keyword」通过后就断言 urls 最后一项，
    // 但首屏请求可能仍在下发途中，最后一项未必是搜索请求 → 并发下偶发失败。
    // 改为直接 poll「存在一条含 keyword 的请求」，再对该条断言分页口径。
    await expect.poll(() => urls.some((u) => u.includes('keyword='))).toBe(true)
    const searchUrl = urls.find((u) => u.includes('keyword=')) as string
    expect(searchUrl).toContain('page=1')

    await page.getByRole('button', { name: '重置' }).click()
    // 同理：等「出现一条不含 keyword 且发生在搜索之后」的请求，而不是只看长度。
    await expect
      .poll(() => {
        const idx = urls.findIndex((u) => u.includes('keyword='))
        return urls.slice(idx + 1).some((u) => !u.includes('keyword='))
      })
      .toBe(true)
  })

  test('空态展示 EmptyState', async ({ page }) => {
    await mockBackend(page, { menus: MENUS_WITH_SPACE })
    await page.route(/\/admin-api\/v1\/kb\/spaces(\?.*)?$/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: ok({ list: [], total: 0 }) }),
    )
    await loginViaForm(page)
    await page.goto('/knowledge/space')
    await expect(page.getByText('暂无数据')).toBeVisible()
  })
})

/**
 * 登录日志页菜单夹具（W3 试点页 1：只读 + page/size）
 */
const MENUS_WITH_LOGINLOG = [
  {
    id: 2,
    parentId: 0,
    menuName: '系统监控',
    menuType: 0,
    path: '/monitor',
    icon: 'Monitor',
    visible: 1,
    status: 1,
    children: [
      {
        id: 21,
        parentId: 2,
        menuName: '登录日志',
        menuType: 1,
        path: 'loginlog',
        component: 'monitor/loginlog/index',
        perms: 'monitor:loginlog:list',
        visible: 1,
        status: 1,
        children: [],
      },
    ],
  },
]

/**
 * 物联网规则页菜单夹具（W3 试点页 2：混合模式 + 自定义页大小 10）
 */
const MENUS_WITH_IOT_RULE = [
  {
    id: 4,
    parentId: 0,
    menuName: '物联网',
    menuType: 0,
    path: '/iot',
    icon: 'Cpu',
    visible: 1,
    status: 1,
    children: [
      {
        id: 41,
        parentId: 4,
        menuName: '规则管理',
        menuType: 1,
        path: 'device-rule',
        component: 'iot/device-rule/index',
        perms: 'iot:rule:list',
        visible: 1,
        status: 1,
        children: [],
      },
    ],
  },
]

test.describe('ProPage 渲染器 · 登录日志（只读 + page/size）', () => {
  test('只读页不渲染新增按钮，首屏按 page/size 请求', async ({ page }) => {
    let captured = ''
    await mockBackend(page, { menus: MENUS_WITH_LOGINLOG })
    await page.route(/\/admin-api\/v1\/login-logs(\?.*)?$/, (route) => {
      captured = route.request().url()
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({
          list: [
            {
              id: 1,
              username: 'admin',
              ip: '10.0.0.1',
              status: 0,
              message: '登录成功',
              loginTime: '2026-12-14 09:00:00',
            },
          ],
          total: 1,
        }),
      })
    })

    await loginViaForm(page)
    await page.goto('/monitor/loginlog')
    await expect(page.getByRole('cell', { name: 'admin' })).toBeVisible()
    // 结果列按 status 渲染为标签
    await expect(page.getByText('成功').first()).toBeVisible()

    // 只读页：无「新增」死按钮（toolbar 已显式覆盖为仅刷新）
    await expect(page.getByRole('button', { name: '新增' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: '刷新' })).toBeVisible()

    // 后端口径为 page/size，不得出现 pageNum/pageSize
    expect(captured).toContain('page=1')
    expect(captured).toContain('size=20')
    expect(captured).not.toContain('pageNum=')
  })
})

test.describe('ProPage 渲染器 · 物联网规则（混合模式）', () => {
  test('首屏按 pageNum/pageSize=1/10 请求，且状态标签按 enabled 渲染', async ({ page }) => {
    let captured = ''
    await mockBackend(page, { menus: MENUS_WITH_IOT_RULE })
    await page.route(/\/integration\/v1\/iot\/rules(\?.*)?$/, (route) => {
      captured = route.request().url()
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({
          list: [
            {
              id: 1,
              ruleName: '温度告警',
              actionType: 'NOTIFY',
              conditionJson: '{"field":"t"}',
              enabled: true,
              updateTime: '2026-12-14 10:00:00',
            },
          ],
          total: 1,
        }),
      })
    })

    await loginViaForm(page)
    await page.goto('/iot/device-rule')
    await expect(page.getByRole('cell', { name: '温度告警' })).toBeVisible()
    await expect(page.getByText('已启用').first()).toBeVisible()

    // 本接口原生 pageNum/pageSize，且首屏条数为迁移前的 10
    expect(captured).toContain('pageNum=1')
    expect(captured).toContain('pageSize=10')
    expect(captured).not.toContain('page=')
  })
})

/**
 * 操作审计页菜单夹具（W4 monitor 域迁移页）
 */
const MENUS_WITH_AUDIT = [
  {
    id: 5,
    parentId: 0,
    menuName: '系统监控',
    menuType: 0,
    path: '/monitor',
    icon: 'Monitor',
    visible: 1,
    status: 1,
    children: [
      {
        id: 51,
        parentId: 5,
        menuName: '操作日志',
        menuType: 1,
        path: 'audit',
        component: 'monitor/audit/index',
        perms: 'monitor:audit:list',
        visible: 1,
        status: 1,
        children: [],
      },
    ],
  },
]

test.describe('ProPage 渲染器 · 操作审计（只读 + 列 slot）', () => {
  test('状态标签与耗时单位正确渲染，按 page/size 请求', async ({ page }) => {
    let captured = ''
    await mockBackend(page, { menus: MENUS_WITH_AUDIT })
    await page.route(/\/admin-api\/v1\/audit-logs(\?.*)?$/, (route) => {
      captured = route.request().url()
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({
          list: [
            {
              id: 1,
              operatorName: 'admin',
              module: 'system',
              operationType: 'UPDATE',
              description: '修改配置',
              requestUrl: '/api/v1/x',
              status: 'SUCCESS',
              duration: 123,
              createTime: '2026-12-14 10:00:00',
            },
          ],
          total: 1,
        }),
      })
    })

    await loginViaForm(page)
    await page.goto('/monitor/audit')
    await expect(page.getByRole('cell', { name: 'admin' })).toBeVisible()
    await expect(page.getByText('成功').first()).toBeVisible()
    // TableColumn.unit 渲染的耗时（迁移前是手写 `${duration}ms`）
    await expect(page.getByText('123ms')).toBeVisible()

    expect(captured).toContain('page=1')
    expect(captured).toContain('size=20')
    expect(captured).not.toContain('pageNum=')
  })
})

// 保留对既有 helpers 菜单夹具的引用，避免未使用告警
void MENUS
