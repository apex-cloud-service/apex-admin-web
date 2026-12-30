/**
 * iot 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 声明本域菜单 component 到视图模块的懒加载映射；由 `router/viewRegistry.ts` 统一聚合。
 */
export const iotViewRoutes: Record<string, () => Promise<unknown>> = {
  'iot/device/index': () => import('@/views/iot/device.vue'),
  'iot/device-rule/index': () => import('@/views/iot/device-rule.vue'),
}
