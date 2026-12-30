/**
 * profile 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 声明个人中心视图懒加载映射；由 `router/viewRegistry.ts` 统一聚合。
 */
export const profileViewRoutes: Record<string, () => Promise<unknown>> = {
  'profile/index': () => import('@/views/profile/index.vue'),
}
