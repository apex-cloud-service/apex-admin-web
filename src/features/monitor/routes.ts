/**
 * monitor 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 声明本域菜单 component 到视图模块的懒加载映射；由 `router/viewRegistry.ts` 统一聚合。
 */
export const monitorViewRoutes: Record<string, () => Promise<unknown>> = {
  'monitor/loginlog/index': () => import('@/views/monitor/loginlog/index.vue'),
  'monitor/audit/index': () => import('@/views/monitor/audit/index.vue'),
  'monitor/api-call-log/index': () => import('@/views/monitor/api-call-log/index.vue'),
  'monitor/online/index': () => import('@/views/monitor/online/index.vue'),
  'monitor/session/index': () => import('@/views/monitor/session.vue'),
  'monitor/dashboard/index': () => import('@/views/monitor/dashboard/index.vue'),
  'monitor/runtime-log/index': () => import('@/views/monitor/runtime-log/index.vue'),
  'monitor/operations/index': () => import('@/views/monitor/operations/index.vue'),
  'monitor/business-log/index': () => import('@/views/monitor/business-log/index.vue'),
}
