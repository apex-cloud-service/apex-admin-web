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
    id: 1, parentId: 0, menuName: '系统管理', menuType: 0, path: '/system', icon: 'Setting',
    visible: 1, status: 1,
    children: [
      {
        id: 12, parentId: 1, menuName: '参数配置', menuType: 1, path: 'config',
        component: 'system/config/index', perms: 'system:config:list', visible: 1, status: 1, children: [],
      },
    ],
  },
]

/** 知识空间页菜单夹具 */
const MENUS_WITH_SPACE = [
  {
    id: 3, parentId: 0, menuName: '知识库', menuType: 0, path: '/knowledge', icon: 'Reading',
    visible: 1, status: 1,
    children: [
      {
        id: 31, parentId: 3, menuName: '知识空间', menuType: 1, path: 'space',
        component: 'knowledge/space/index', perms: 'kb:space:list', visible: 1, status: 1, children: [],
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
        body: ok({ list: [{ id: 1, name: '默认空间', description: 'd', status: 1, updateTime: '2026-11-29 10:00:00' }], total: 1 }),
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
    await expect.poll(() => urls.some((u) => u.includes('keyword='))).toBe(true)
    expect(urls[urls.length - 1]).toContain('page=1')

    await page.getByRole('button', { name: '重置' }).click()
    await expect.poll(() => urls.length).toBeGreaterThan(2)
    // 重置后不应再带 keyword
    expect(urls[urls.length - 1]).not.toContain('keyword=')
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

// 保留对既有 helpers 菜单夹具的引用，避免未使用告警
void MENUS