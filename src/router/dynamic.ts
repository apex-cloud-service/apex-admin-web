/**
 * 动态路由构建
 * ------------------------------------------------------------------
 * 将后端菜单树（/admin-api/v1/menus）转换为 Vue Router 路由记录：
 * - 目录（menuType=0）：作为分组父节点
 * - 菜单（menuType=1）：挂载到 AdminLayout children
 * - 按钮（menuType=2）：不生成路由，仅用于权限码
 * 组件通过「组件名 → 视图模块」注册表解析，避免动态 import 路径逃逸。
 *
 * 状态语义说明：
 * - 路由生成不读取菜单 status，后端菜单状态不参与注册或过滤；
 * - visible：0=隐藏 1=显示，隐藏菜单仍注册路由（可直接访问）；侧边栏仅按 Root 直接子项的
 *   title/hidden 过滤，目录内子项不会再次过滤 hidden。
 * - 空目录（无可解析子菜单）不生成路由；permissions 参数当前未参与过滤。
 */
import type { RouteRecordRaw } from 'vue-router'
import { listMenuTree } from '@/api/system'
import { listPublishedPages } from '@/api/lowcode'
import { logger } from '@/utils/logger'
import type { MenuNode } from '@/types'

import { VIEW_REGISTRY } from '@/router/viewRegistry'

/** 兼容旧引用：后端 component 字段 → 聚合视图注册表 */
export { VIEW_REGISTRY } from '@/router/viewRegistry'

/**
 * 将单个菜单节点转换为路由记录（递归处理子节点）。
 * @param node 菜单节点
 * @returns 路由记录，或 null（按钮/无效组件不生成）
 */
function toRouteRecord(node: MenuNode): RouteRecordRaw | null {
  // 按钮（menuType=2）不生成路由
  if (node.menuType === 2) return null
  // 目录：作为纯分组，挂载子路由
  if (node.menuType === 0) {
    const children = (node.children || []).map(toRouteRecord).filter((r): r is RouteRecordRaw => r !== null)
    if (children.length === 0) return null
    return {
      path: node.path || `/${node.id}`,
      redirect: children[0].path,
      meta: { title: node.menuName, icon: node.icon, hidden: node.visible === 0 },
      children,
    }
  }
  // 菜单：需可解析的组件
  const component = (node.component || '').replace(/^\/+/, '')
  const loader = VIEW_REGISTRY[component]
  if (!loader) return null
  return {
    path: node.path || `/${node.id}`,
    name: `menu-${node.id}`,
    component: loader,
    meta: {
      title: node.menuName,
      icon: node.icon,
      perms: node.perms,
      lowcodeComponent: component === 'lowcode/render',
      // visible=0 只设置 hidden，仍注册路由；侧栏仅过滤 Root 直接子项，目录子项不再次过滤
      hidden: node.visible === 0,
    },
  }
}

/**
 * 将已发布低代码页面转换为动态路由记录。
 * 按 routePath 注册渲染入口；缺失路径的条目跳过，
 * 与已有路径冲突时保留先注册者并输出告警（不再静默跳过）。
 * @param pages 已发布页面清单（兼容后端新增扩展字段）
 * @param existingPaths 已占用的路由路径集合（同时用于去重）
 * @returns 路由记录数组
 */
function toPublishedPageRoutes(
  pages: Array<{
    code: string
    name: string
    routePath?: string
    icon?: string
    perms?: string
    releaseVersion?: number
    formCode?: string
    [key: string]: unknown
  }>,
  existingPaths: Set<string>,
  lowcodeMenuPaths: Set<string> = new Set(),
): RouteRecordRaw[] {
  const routes: RouteRecordRaw[] = []
  for (const page of pages) {
    const raw = (page.routePath || '').trim()
    if (!raw || !page.code) continue
    const path = raw.startsWith('/') ? raw : `/${raw}`
    if (existingPaths.has(path)) {
      // 已由 sys_menu 登记的低代码菜单路由已绑定 pageCode，无需重复注册
      if (!lowcodeMenuPaths.has(path)) {
        logger.warn(`[lowcode] 已发布页面「${page.code}」的路由路径 ${path} 与已有路由冲突，已跳过注册`)
      }
      continue
    }
    existingPaths.add(path)
    routes.push({
      path,
      name: `lowcode-page-${page.code}`,
      component: () => import('@/views/lowcode/render.vue'),
      meta: {
        title: page.name || page.code,
        icon: page.icon,
        perms: page.perms,
        pageCode: page.code,
        lowcodePage: true,
        hidden: false,
      },
    })
  }
  return routes
}

/**
 * 拉取菜单树与已发布低代码页面并构建动态路由。
 * 已发布页面清单拉取失败时不阻断菜单路由生成。
 * @param _permissions 当前用户权限码；当前未参与过滤，保留参数供后续扩展
 * @returns 路由记录数组（未登记的组件与空目录被跳过）
 */
export async function buildDynamicRoutes(_permissions: string[]): Promise<RouteRecordRaw[]> {
  const [menus, publishedPages] = await Promise.all([
    listMenuTree(),
    // 接口可能返回 null（如无已发布页面或统一响应 data:null），须归一化为空数组，
    // 否则 toPublishedPageRoutes 遍历会抛错并导致整个动态路由回滚
    listPublishedPages()
      .then((pages) => (Array.isArray(pages) ? pages : []))
      .catch(() => []),
  ])
  const routes = menus.map(toRouteRecord).filter((r): r is RouteRecordRaw => r !== null)
  // 低代码页面菜单（sys_menu component=lowcode/render）与已发布页面按 routePath 对齐：
  // 匹配的菜单路由绑定 pageCode/lowcodePage 并保留菜单顺序，未匹配的旧菜单路由移除。
  const pageByPath = new Map<string, (typeof publishedPages)[number]>()
  for (const page of publishedPages) {
    const raw = (page.routePath || '').trim()
    if (!raw || !page.code) continue
    pageByPath.set(raw.startsWith('/') ? raw : `/${raw}`, page)
  }
  const lowcodeMenuPaths = new Set<string>()
  const pruneMenuRoutes = (items: RouteRecordRaw[], parentPath = ''): RouteRecordRaw[] => {
    const kept: RouteRecordRaw[] = []
    for (const item of items) {
      const raw = item.path || ''
      const full = raw.startsWith('/') ? raw : `${parentPath.replace(/\/$/, '')}/${raw}`
      if (item.meta?.lowcodeComponent === true) {
        const page = pageByPath.get(full)
        if (!page) continue
        item.meta = {
          ...item.meta,
          title: page.name || item.meta.title,
          icon: page.icon || item.meta.icon,
          perms: page.perms ?? item.meta.perms,
          pageCode: page.code,
          lowcodePage: true,
        }
        lowcodeMenuPaths.add(full)
        kept.push(item)
        continue
      }
      if (item.children?.length) {
        const children = pruneMenuRoutes(item.children, full)
        if (children.length === 0) continue
        item.children = children
      }
      kept.push(item)
    }
    return kept
  }
  const menuRoutes = pruneMenuRoutes(routes)
  // 收集菜单路由已占用路径（含目录与子路由），避免已发布页面覆盖菜单
  const existingPaths = new Set<string>()
  const collectPaths = (items: RouteRecordRaw[], parentPath = ''): void => {
    for (const item of items) {
      const raw = item.path || ''
      const full = raw.startsWith('/') ? raw : `${parentPath.replace(/\/$/, '')}/${raw}`
      existingPaths.add(full || '/')
      if (item.children?.length) collectPaths(item.children, full)
    }
  }
  collectPaths(menuRoutes)
  menuRoutes.push(...toPublishedPageRoutes(publishedPages, existingPaths, lowcodeMenuPaths))
  return menuRoutes
}
