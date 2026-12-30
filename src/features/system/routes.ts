/**
 * system 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 声明本域菜单 component 到视图模块的懒加载映射；由 `router/viewRegistry.ts` 统一聚合。
 * 历史别名（auth-config、oauth2-clients）指向既有 auth/index 视图，保持后端菜单兼容。
 */
export const systemViewRoutes: Record<string, () => Promise<unknown>> = {
  'system/user/index': () => import('@/views/system/user/index.vue'),
  'system/role/index': () => import('@/views/system/role/index.vue'),
  'system/menu/index': () => import('@/views/system/menu/index.vue'),
  'system/dept/index': () => import('@/views/system/dept/index.vue'),
  'system/dict/index': () => import('@/views/system/dict/index.vue'),
  'system/config/index': () => import('@/views/system/config/index.vue'),
  'system/database/index': () => import('@/views/system/database/index.vue'),
  'system/job/index': () => import('@/views/system/job/index.vue'),
  'system/job/query': () => import('@/views/system/job/query.vue'),
  'system/generator/index': () => import('@/views/system/generator/index.vue'),
  'system/auth/index': () => import('@/views/system/auth/index.vue'),
  'system/auth-config/index': () => import('@/views/system/auth/index.vue'),
  'system/oauth2-clients/index': () => import('@/views/system/auth/index.vue'),
  'system/sso/index': () => import('@/views/system/sso/index.vue'),
  'system/masking/index': () => import('@/views/system/masking/index.vue'),
  'system/tenant/index': () => import('@/views/system/tenant/index.vue'),
  'system/tenant-package/index': () => import('@/views/system/tenant-package/index.vue'),
  'system/open-app/index': () => import('@/views/system/open-app/index.vue'),
  'system/capability/index': () => import('@/views/system/capability/index.vue'),
  'system/security/index': () => import('@/views/system/security/index.vue'),
}
