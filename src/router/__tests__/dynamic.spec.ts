/**
 * 动态路由构建单元测试
 * ------------------------------------------------------------------
 * 覆盖菜单树到路由记录的转换：
 * - 按钮节点不生成路由
 * - 未登记 component 的菜单被跳过
 * - 空目录被跳过，目录 redirect 指向首个子路由
 * - visible=0 保留路由但标记 hidden
 * - status 不参与过滤（历史种子数据 status 口径不一致）
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const systemApi = vi.hoisted(() => ({ listMenuTree: vi.fn() }))
const lowcodeApi = vi.hoisted(() => ({ listPublishedPages: vi.fn() }))
vi.mock('@/api/system', () => systemApi)
vi.mock('@/api/lowcode', () => lowcodeApi)

import { buildDynamicRoutes } from '@/router/dynamic'
import type { MenuNode } from '@/types'

/** 构造菜单节点（补齐必填字段） */
function menu(partial: Partial<MenuNode>): MenuNode {
  return {
    id: 1,
    parentId: 0,
    menuName: '菜单',
    menuType: 1,
    status: 1,
    ...partial,
  }
}

describe('buildDynamicRoutes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    lowcodeApi.listPublishedPages.mockResolvedValue([])
  })

  it('按钮节点不生成路由', async () => {
    systemApi.listMenuTree.mockResolvedValue([menu({ id: 1, menuType: 2, component: 'system/user/index' })])

    expect(await buildDynamicRoutes([])).toEqual([])
  })

  it('未登记的 component 被跳过', async () => {
    systemApi.listMenuTree.mockResolvedValue([menu({ id: 2, path: '/unknown', component: 'not/registered' })])

    expect(await buildDynamicRoutes([])).toEqual([])
  })

  it('兼容历史菜单的认证配置组件别名与前导斜杠', async () => {
    systemApi.listMenuTree.mockResolvedValue([
      menu({ id: 201, path: '/system/oauth2-clients', component: '/system/oauth2-clients/index' }),
      menu({ id: 202, path: '/system/auth-config', component: 'system/auth-config/index' }),
    ])

    const routes = await buildDynamicRoutes([])

    expect(routes).toHaveLength(2)
    expect(routes.map((route) => route.path)).toEqual(['/system/oauth2-clients', '/system/auth-config'])
  })

  it('已登记菜单生成带 meta 的路由并保留权限码', async () => {
    systemApi.listMenuTree.mockResolvedValue([
      menu({
        id: 3,
        path: '/system/user',
        component: 'system/user/index',
        menuName: '用户管理',
        icon: 'User',
        perms: 'system:user:list',
      }),
    ])

    const routes = await buildDynamicRoutes([])

    expect(routes).toHaveLength(1)
    expect(routes[0]).toMatchObject({
      path: '/system/user',
      name: 'menu-3',
      meta: { title: '用户管理', icon: 'User', perms: 'system:user:list', hidden: false },
    })
    expect(typeof routes[0].component).toBe('function')
  })

  it('目录挂载有效子路由并重定向到首个', async () => {
    systemApi.listMenuTree.mockResolvedValue([
      menu({
        id: 10,
        menuType: 0,
        path: '/system',
        menuName: '系统管理',
        children: [
          menu({ id: 11, path: 'user', component: 'system/user/index' }),
          menu({ id: 12, menuType: 2, component: 'system/user/index' }),
        ],
      }),
    ])

    const routes = await buildDynamicRoutes([])

    expect(routes).toHaveLength(1)
    expect(routes[0].path).toBe('/system')
    expect(routes[0].redirect).toBe('user')
    expect(routes[0].children).toHaveLength(1)
  })

  it('没有有效子路由的目录被跳过', async () => {
    systemApi.listMenuTree.mockResolvedValue([
      menu({ id: 20, menuType: 0, path: '/empty', children: [menu({ id: 21, menuType: 2 })] }),
      menu({ id: 22, menuType: 0, path: '/no-children' }),
    ])

    expect(await buildDynamicRoutes([])).toEqual([])
  })

  it('visible=0 保留路由但标记 hidden', async () => {
    systemApi.listMenuTree.mockResolvedValue([
      menu({ id: 30, path: '/hidden', component: 'system/user/index', visible: 0 }),
    ])

    const routes = await buildDynamicRoutes([])

    expect(routes[0].path).toBe('/hidden')
    expect(routes[0].meta?.hidden).toBe(true)
  })

  it('status=0 的菜单仍生成路由', async () => {
    systemApi.listMenuTree.mockResolvedValue([
      menu({ id: 40, path: '/disabled', component: 'system/user/index', status: 0 }),
    ])

    expect(await buildDynamicRoutes([])).toHaveLength(1)
  })

  it('已发布页面按 routePath 注册并写入 pageCode', async () => {
    systemApi.listMenuTree.mockResolvedValue([])
    lowcodeApi.listPublishedPages.mockResolvedValue([
      {
        code: 'customer_page',
        name: '客户列表',
        routePath: 'lowcode/render/customer_page',
        icon: 'User',
        perms: 'lowcode:page:read',
      },
    ])

    const routes = await buildDynamicRoutes([])

    expect(routes).toHaveLength(1)
    expect(routes[0]).toMatchObject({
      path: '/lowcode/render/customer_page',
      name: 'lowcode-page-customer_page',
      meta: {
        title: '客户列表',
        icon: 'User',
        perms: 'lowcode:page:read',
        pageCode: 'customer_page',
        lowcodePage: true,
        hidden: false,
      },
    })
    expect(typeof routes[0].component).toBe('function')
  })

  it('已发布页面缺失 routePath/code 或与菜单路径冲突时跳过，冲突输出告警', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    systemApi.listMenuTree.mockResolvedValue([menu({ id: 50, path: '/system/user', component: 'system/user/index' })])
    lowcodeApi.listPublishedPages.mockResolvedValue([
      { code: 'no_path', name: '无路径', routePath: '' },
      { code: '', name: '无编码', routePath: '/lowcode/render/empty' },
      { code: 'dup_menu', name: '冲突', routePath: '/system/user', releaseVersion: 2, formCode: 'f1' },
      { code: 'dup_self', name: '重复一', routePath: '/lowcode/render/dup', releaseVersion: 1, extra: 'ignored' },
      { code: 'dup_self2', name: '重复二', routePath: '/lowcode/render/dup' },
    ])

    const routes = await buildDynamicRoutes([])

    const paths = routes.map((r) => r.path)
    expect(paths).toContain('/system/user')
    expect(paths).toContain('/lowcode/render/dup')
    expect(paths).not.toContain('/lowcode/render/empty')
    expect(paths.filter((p) => p === '/lowcode/render/dup')).toHaveLength(1)
    expect(routes.filter((r) => String(r.name).startsWith('lowcode-page-'))).toHaveLength(1)
    expect(warnSpy).toHaveBeenCalledTimes(2)
    const warnText = warnSpy.mock.calls.flat().join(' ')
    expect(warnText).toContain('dup_menu')
    expect(warnText).toContain('dup_self2')
    expect(routes.find((r) => r.path === '/lowcode/render/dup')?.name).toBe('lowcode-page-dup_self')
    warnSpy.mockRestore()
  })

  it('sys_menu 登记的低代码页面菜单应绑定 pageCode 并移除未发布的旧菜单', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    systemApi.listMenuTree.mockResolvedValue([
      menu({
        id: 7225,
        menuType: 0,
        path: '/lowcode',
        menuName: '低代码平台',
        children: [
          menu({
            id: 7301,
            parentId: 7225,
            menuName: '客户管理',
            menuType: 1,
            path: '/lowcode/render/customer_page',
            component: 'lowcode/render',
            perms: 'lowcode:page:read',
          }),
          menu({
            id: 7302,
            parentId: 7225,
            menuName: '已下线页面',
            menuType: 1,
            path: '/lowcode/render/offline',
            component: 'lowcode/render',
          }),
        ],
      }),
    ])
    lowcodeApi.listPublishedPages.mockResolvedValue([
      {
        code: 'customer_page',
        name: '客户管理',
        routePath: '/lowcode/render/customer_page',
        perms: 'lowcode:page:read,lowcode:page:update',
        releaseVersion: 2,
      },
    ])

    const routes = await buildDynamicRoutes([])

    expect(routes).toHaveLength(1)
    const directory = routes[0]
    expect(directory.children).toHaveLength(1)
    expect(directory.children?.[0]?.path).toBe('/lowcode/render/customer_page')
    expect(directory.children?.[0]?.meta).toMatchObject({
      pageCode: 'customer_page',
      lowcodePage: true,
      perms: 'lowcode:page:read,lowcode:page:update',
    })
    expect(routes.some((r) => String(r.name).startsWith('lowcode-page-'))).toBe(false)
    expect(warnSpy).not.toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  it('已发布页面清单返回 null 时按空清单处理，不阻断菜单路由', async () => {
    systemApi.listMenuTree.mockResolvedValue([menu({ id: 61, path: '/system/user', component: 'system/user/index' })])
    // 统一响应 data:null 时 get 可能返回 null，此处验证不会因遍历 null 抛错而回滚路由
    lowcodeApi.listPublishedPages.mockResolvedValue(null)

    const routes = await buildDynamicRoutes([])

    expect(routes).toHaveLength(1)
    expect(routes[0].path).toBe('/system/user')
  })

  it('已发布页面清单失败不阻断菜单路由', async () => {
    systemApi.listMenuTree.mockResolvedValue([menu({ id: 60, path: '/system/user', component: 'system/user/index' })])
    lowcodeApi.listPublishedPages.mockRejectedValue(new Error('boom'))

    const routes = await buildDynamicRoutes([])

    expect(routes).toHaveLength(1)
    expect(routes[0].path).toBe('/system/user')
  })

  it('V94 四个低代码菜单 component 均可解析', async () => {
    systemApi.listMenuTree.mockResolvedValue([
      menu({
        id: 7225,
        menuType: 0,
        path: '/lowcode',
        menuName: '低代码平台',
        children: [
          menu({ id: 7226, path: 'form', component: 'lowcode/form/index' }),
          menu({ id: 7227, path: 'page', component: 'lowcode/page/index' }),
          menu({ id: 7228, path: 'form-designer', component: 'lowcode/form-designer/index' }),
          menu({ id: 7229, path: 'page-designer', component: 'lowcode/page-designer/index' }),
        ],
      }),
    ])

    const routes = await buildDynamicRoutes([])

    expect(routes).toHaveLength(1)
    expect(routes[0].children).toHaveLength(4)
    for (const child of routes[0].children ?? []) {
      expect(typeof child.component).toBe('function')
    }
  })
})
