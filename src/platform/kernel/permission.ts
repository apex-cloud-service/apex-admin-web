/**
 * 平台权限内核（FE-045 W2）
 * ------------------------------------------------------------------
 * 路由权限判定与按钮权限 Store 的唯一平台入口。
 * 判定语义与迁移前完全一致：
 * - 路由声明 meta.perms 时支持逗号分隔多权限码，命中任意一个即可访问；
 * - 权限未加载完成或集合为空时 fail-closed，避免绕过菜单直达受保护页面；
 * - 低代码发布页未声明 perms 或非低代码页时放行。
 * 旧 `@/router/permissionGuard` 路径保留为薄再导出。
 */
export { usePermissionStore } from '@/stores/permission'

/**
 * 判断当前用户是否可访问声明了权限码的路由。
 *
 * @param perms 路由 meta.perms（逗号分隔）
 * @param granted 当前用户权限码集合
 * @param permissionsLoaded 权限接口是否成功加载
 * @returns 未声明 perms 时返回 true；否则按权限码判定
 */
export function canAccessRoute(perms: string | undefined, granted: string[], permissionsLoaded: boolean): boolean {
  const required = (perms ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  if (required.length === 0) return true
  if (!permissionsLoaded || granted.length === 0) return false
  return required.some((code) => granted.includes(code))
}

/**
 * 判断当前用户是否可访问低代码发布页。
 *
 * @param lowcodePage 路由 meta.lowcodePage
 * @param perms 路由 meta.perms（逗号分隔）
 * @param granted 当前用户权限码集合
 * @returns 非低代码页或未声明 perms 时返回 true；否则按权限码判定
 */
export function canAccessLowcodeRoute(
  lowcodePage: boolean | undefined,
  perms: string | undefined,
  granted: string[],
): boolean {
  if (lowcodePage !== true) return true
  return canAccessRoute(perms, granted, granted.length > 0)
}
