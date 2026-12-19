/**
 * 低代码页面路由权限判定
 * ------------------------------------------------------------------
 * 仅在路由 meta.lowcodePage 为 true 且存在 perms 时生效：
 * - perms 支持逗号分隔的多个权限码，命中任意一个即可访问；
 * - 权限集为空时 fail-closed，避免绕过菜单直达受保护页面。
 */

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
  const required = (perms ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  if (required.length === 0) return true
  return granted.length > 0 && required.some((code) => granted.includes(code))
}
