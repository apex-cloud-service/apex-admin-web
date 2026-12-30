/**
 * 平台路由守卫与动态路由入口（FE-045 W2）
 * ------------------------------------------------------------------
 * 路由权限判定统一从权限内核导出；动态路由构建仍由 `router/dynamic` 承担。
 * 页面壳层与守卫通过本模块接入，避免各处直接散用内部实现。
 */
export { canAccessLowcodeRoute, canAccessRoute } from './permission'
export { buildDynamicRoutes } from '@/router/dynamic'
export type { RouteRecordRaw } from 'vue-router'
