/**
 * data 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 声明本域菜单 component 到视图模块的懒加载映射；由 `router/viewRegistry.ts` 统一聚合。
 */
export const dataViewRoutes: Record<string, () => Promise<unknown>> = {
  'data/document/index': () => import('@/views/data/document/index.vue'),
  'data/chart/index': () => import('@/views/data/chart/index.vue'),
  'data/file-share/index': () => import('@/views/data/file-share/index.vue'),
}
