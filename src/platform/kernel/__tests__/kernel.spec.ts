/**
 * 平台内核入口契约测试（FE-045 W2）
 * ------------------------------------------------------------------
 * 校验旧路径与平台内核导出同一实现，防止重构后出现两套权限/请求语义。
 */
import { describe, expect, it } from 'vitest'
import * as legacyGuard from '@/router/permissionGuard'
import * as kernel from '@/platform/kernel'
import * as legacyRequest from '@/utils/request'
import * as legacyUser from '@/stores/user'
import * as legacyPermission from '@/stores/permission'

describe('platform/kernel 统一入口', () => {
  it('权限判定与旧 permissionGuard 导出为同一函数', () => {
    expect(kernel.canAccessRoute).toBe(legacyGuard.canAccessRoute)
    expect(kernel.canAccessLowcodeRoute).toBe(legacyGuard.canAccessLowcodeRoute)
  })

  it('会话与权限 Store 复用既有实现', () => {
    expect(kernel.useUserStore).toBe(legacyUser.useUserStore)
    expect(kernel.usePermissionStore).toBe(legacyPermission.usePermissionStore)
  })

  it('请求内核与错误提示复用旧 request 实现', () => {
    expect(kernel.request).toBe(legacyRequest.request)
    expect(kernel.get).toBe(legacyRequest.get)
    expect(kernel.post).toBe(legacyRequest.post)
    expect(kernel.put).toBe(legacyRequest.put)
    expect(kernel.del).toBe(legacyRequest.del)
    expect(kernel.authorizedFetch).toBe(legacyRequest.authorizedFetch)
    expect(kernel.refreshAccessTokenOnce).toBe(legacyRequest.refreshAccessTokenOnce)
    expect(kernel.showError).toBe(legacyRequest.showError)
    expect(kernel.ApiError).toBe(legacyRequest.ApiError)
  })

  it('路由内核保留动态路由构建与守卫语义', () => {
    expect(typeof kernel.buildDynamicRoutes).toBe('function')
    // 未声明权限码直接放行；声明后权限未加载 fail-closed
    expect(kernel.canAccessRoute(undefined, [], false)).toBe(true)
    expect(kernel.canAccessRoute('system:user:list', [], false)).toBe(false)
    expect(kernel.canAccessRoute('a,b', ['b'], true)).toBe(true)
    expect(kernel.canAccessLowcodeRoute(true, 'lowcode:page:view', [])).toBe(false)
  })
})
