/**
 * workflow 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 声明本域菜单 component 到视图模块的懒加载映射；由 `router/viewRegistry.ts` 统一聚合。
 */
export const workflowViewRoutes: Record<string, () => Promise<unknown>> = {
  'workflow/monitor/index': () => import('@/views/workflow/monitor/index.vue'),
  'workflow/definition/index': () => import('@/views/workflow/definition/index.vue'),
  'workflow/designer/index': () => import('@/views/workflow/designer/index.vue'),
}
