/**
 * knowledge 业务域视图路由清单（FE-045 W4）
 * ------------------------------------------------------------------
 * 声明本域菜单 component 到视图模块的懒加载映射；由 `router/viewRegistry.ts` 统一聚合。
 */
export const knowledgeViewRoutes: Record<string, () => Promise<unknown>> = {
  'knowledge/space/index': () => import('@/views/knowledge/space/index.vue'),
  'knowledge/document/index': () => import('@/views/knowledge/document/index.vue'),
  'knowledge/search/index': () => import('@/views/knowledge/search/index.vue'),
  'knowledge/chat/index': () => import('@/views/knowledge/chat/index.vue'),
}
