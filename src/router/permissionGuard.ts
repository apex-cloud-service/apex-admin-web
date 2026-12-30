/**
 * 路由权限判定（兼容再导出）
 * ------------------------------------------------------------------
 * 实现已迁至 `@/platform/kernel/permission`；本文件保留原导出路径，保证既有
 * `router/index.ts` 引用与单测无需改动即可复用同一权限语义。
 */
export { canAccessLowcodeRoute, canAccessRoute } from '@/platform/kernel/permission'
