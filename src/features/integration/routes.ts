/**
 * integration 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 声明连接器视图懒加载映射；由 `router/viewRegistry.ts` 统一聚合。
 */
export const integrationViewRoutes: Record<string, () => Promise<unknown>> = {
  'integration/connector/index': () => import('@/views/integration/connector.vue'),
}
