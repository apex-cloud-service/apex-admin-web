/**
 * 路由表
 * ------------------------------------------------------------------
 * - 静态路由：登录页、根布局（AdminLayout）
 * - 动态路由：由后端菜单树驱动生成（见 buildDynamicRoutes）
 * - 全局守卫：未登录跳登录页；已登录但身份未加载时拉取身份并生成动态路由
 */

import { logger } from '@/utils/logger'
import { shallowReactive } from 'vue'
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { getToken } from '@/utils/auth'
import AdminLayout from '@/layouts/AdminLayout.vue'
import { useUserStore } from '@/platform/kernel/session'
import { canAccessLowcodeRoute, canAccessRoute } from '@/platform/kernel/permission'
import { buildDynamicRoutes } from '@/platform/kernel/router'

/** 静态路由（不参与权限控制） */
export const staticRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/oauth2/callback',
    name: 'OAuth2Callback',
    component: () => import('@/views/oauth2/callback.vue'),
    meta: { title: 'OAuth2 授权回调', public: true, hidden: true },
  },
  {
    // 授权同意页（OAuth2 consent）：方案 §12.3 要求「匿名可访问」的独立页。
    // 页面自身不依赖登录态即可渲染（展示 client_id 与 scope）；未登录时提交前
    // 先跳登录并携带本页完整地址回跳，登录后再完成同意——同意记录必须绑定
    // 已认证主体（后端 /oauth2/consent 亦要求认证），因此本页 public 但提交受登录保护。
    path: '/oauth2/consent',
    name: 'OAuth2Consent',
    component: () => import('@/views/oauth2/consent.vue'),
    meta: { title: '授权确认', public: true, hidden: true },
  },
  {
    // 办公平台（飞书/钉钉/企微）授权回调页：平台重定向回来时用户尚未登录，
    // 必须 public 放行；页面自行用 code/state 调 /api/v1/office/callback 换取会话。
    path: '/office/callback',
    name: 'OfficeCallback',
    component: () => import('@/views/office/callback.vue'),
    meta: { title: '办公平台授权回调', public: true, hidden: true },
  },
  {
    // 自助密码找回独立页（匿名）：三段式申请/校验/重设，
    // 与登录页内的找回弹窗共用 /auth/v2/password-recovery 契约。
    path: '/password-recovery',
    name: 'PasswordRecovery',
    component: () => import('@/views/public/password-recovery.vue'),
    meta: { title: '密码找回', public: true },
  },
  {
    // 文件分享匿名兑换页（匿名）：凭分享令牌兑换元信息并下载，
    // 令牌即凭证，可经 /share?token=xxx 直达。
    path: '/share',
    name: 'ShareExchange',
    component: () => import('@/views/public/share-exchange.vue'),
    meta: { title: '文件分享兑换', public: true, hidden: true },
  },
  {
    path: '/',
    name: 'Root',
    component: AdminLayout,
    redirect: '/dashboard',
    // 静态注册工作台，使其在动态菜单未生成或加载失败时仍可匹配；
    // 未登录访问（包括 NotFound）仍由全局守卫跳转登录页。
    children: shallowReactive<RouteRecordRaw[]>([
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '工作台', icon: 'Odometer' },
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/profile/index.vue'),
        meta: { title: '个人中心', hidden: true },
      },
      {
        path: 'workflow/monitor/dashboard',
        redirect: 'workflow/monitor',
      },
      {
        path: 'workflow/monitor',
        name: 'WorkflowMonitor',
        component: () => import('@/views/workflow/monitor/index.vue'),
        meta: { title: '工作流监控', hidden: true },
      },
      {
        path: 'workflow/instances/:id',
        name: 'WorkflowInstanceDetail',
        component: () => import('@/views/workflow/monitor/InstanceDetail.vue'),
        meta: { title: '流程详情', hidden: true, activeMenu: '/workflow/monitor' },
      },
      {
        path: 'workflow/designer',
        name: 'WorkflowDesigner',
        component: () => import('@/views/workflow/designer/index.vue'),
        meta: { title: '流程设计器', hidden: true },
      },
      {
        path: 'lowcode/data-model',
        name: 'LowcodeDataModel',
        component: () => import('@/views/lowcode/data-model/index.vue'),
        meta: { title: '数据模型设计', hidden: true },
      },
      {
        path: 'demo/file-upload',
        name: 'FileUploadDemo',
        component: () => import('@/views/demo/FileUploadDemo.vue'),
        meta: { title: '文件上传测试', icon: 'Upload', hidden: true },
      },
      {
        path: 'demo/file-upload-enhanced',
        name: 'FileUploadEnhancedDemo',
        component: () => import('@/views/demo/FileUploadEnhancedDemo.vue'),
        meta: { title: '文件上传增强版', icon: 'Upload', hidden: true },
      },
      {
        path: '403',
        name: 'Forbidden',
        component: () => import('@/views/error/Forbidden.vue'),
        meta: { title: '无访问权限', hidden: true },
      },
    ]),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/error/NotFound.vue'),
    meta: { title: '页面不存在' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes: staticRoutes,
})

/** 动态路由是否已生成标记 */
let dynamicRoutesAdded = false

/**
 * 登录后（或刷新后）生成菜单驱动的动态路由。
 * 由前端路由守卫调用；失败时回滚已注册的动态路由并保留静态路由，
 * 后续导航可重试。挂载分两步：逐条 addRoute('Root') 使路由立即可匹配，
 * 再同步推入根记录 children 使 AdminLayout 菜单渲染可见；两处必须一致。
 */
export async function setupDynamicRoutes(): Promise<void> {
  if (dynamicRoutesAdded) return
  const userStore = useUserStore()
  // 记录每条 addRoute 的卸载函数：中途失败时逆序回滚，避免残留半套动态路由
  const removeRoutes: Array<() => void> = []
  try {
    const routes = await buildDynamicRoutes(userStore.permissions)
    // 双重检查：并发调用（如守卫重入）时只在首个完成注册
    if (dynamicRoutesAdded) return
    const rootRecord = router.options.routes.find((r) => r.name === 'Root')
    if (!rootRecord?.children) return
    for (const route of routes) {
      removeRoutes.push(router.addRoute('Root', route))
    }
    rootRecord.children.push(...routes)
    dynamicRoutesAdded = true
  } catch {
    removeRoutes.reverse().forEach((remove) => remove())
    logger.warn('[router] 动态路由生成失败，已降级为静态路由')
  }
}

/** 全局前置守卫 */
router.beforeEach(async (to) => {
  const hasToken = !!getToken()
  // 公开页面（meta.public=true，如登录、OAuth 回调、密码找回、分享兑换）直接放行；
  // NotFound 未声明 public，仍受登录与动态路由流程约束
  if (to.meta.public) return true
  // 未登录 → 登录页并携带回跳地址
  if (!hasToken) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  const userStore = useUserStore()
  if (!userStore.initialized) {
    try {
      await userStore.loadIdentity()
    } catch {
      userStore.clearLocal()
      return { path: '/login' }
    }
  }
  if (!dynamicRoutesAdded) {
    await setupDynamicRoutes()
  }
  // 动态路由刚生成时，本次导航可能已按旧路由表解析成 NotFound；
  // 重新解析后可匹配则 replace 到真实路径（保留 query/hash，避免丢参数）
  if (dynamicRoutesAdded && to.name === 'NotFound' && router.resolve(to.fullPath).name !== 'NotFound') {
    return { path: to.path, query: to.query, hash: to.hash, replace: true }
  }
  // 低代码发布页在路由层执行权限校验，防止绕开菜单可见性直达 URL。
  // 其它存量菜单路由暂维持原有可见性控制，避免未登记的历史权限码误拦已上线页面。
  const lowcodeAllowed = canAccessLowcodeRoute(
    to.meta.lowcodePage === true,
    typeof to.meta.perms === 'string' ? to.meta.perms : undefined,
    userStore.permissions,
  )
  const routeAllowed = canAccessRoute(
    typeof to.meta.perms === 'string' ? to.meta.perms : undefined,
    userStore.permissions,
    userStore.permissionsLoaded,
  )
  if (!lowcodeAllowed || !routeAllowed) {
    return { path: '/403', replace: true }
  }
  return true
})

export default router
