/**
 * dashboard 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 声明工作台视图懒加载映射；由 `router/viewRegistry.ts` 统一聚合。
 */
export const dashboardViewRoutes: Record<string, () => Promise<unknown>> = {
  'dashboard/index': () => import('@/views/dashboard/index.vue'),
}
