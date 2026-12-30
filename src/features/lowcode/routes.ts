/**
 * lowcode 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 设计态（表单/页面设计器、管理页）与运行态渲染入口 `lowcode/render` 均在此声明；
 * 已发布页面的动态 routePath 由 `router/dynamic.ts` 单独注册并复用 render 视图。
 */
export const lowcodeViewRoutes: Record<string, () => Promise<unknown>> = {
  'lowcode/form/index': () => import('@/views/lowcode/form/index.vue'),
  'lowcode/page/index': () => import('@/views/lowcode/page/index.vue'),
  'lowcode/form-designer/index': () => import('@/views/lowcode/form-designer/index.vue'),
  'lowcode/page-designer/index': () => import('@/views/lowcode/page-designer/index.vue'),
  'lowcode/render': () => import('@/views/lowcode/render.vue'),
  'lowcode/package/index': () => import('@/views/lowcode/package/index.vue'),
  'lowcode/data-model/index': () => import('@/views/lowcode/data-model/index.vue'),
}
