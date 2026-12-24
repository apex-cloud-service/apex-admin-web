/**
 * 低代码页面路由权限判定测试
 */
import { describe, expect, it } from 'vitest'
import { canAccessLowcodeRoute, canAccessRoute } from '../permissionGuard'

describe('canAccessLowcodeRoute', () => {
  it('非低代码页面或未声明权限码时放行', () => {
    expect(canAccessLowcodeRoute(false, 'lowcode:page:read', [])).toBe(true)
    expect(canAccessLowcodeRoute(true, '', [])).toBe(true)
    expect(canAccessLowcodeRoute(true, undefined, [])).toBe(true)
  })

  it('低代码页面按逗号分隔权限码任一命中放行', () => {
    expect(canAccessLowcodeRoute(true, 'lowcode:page:read, lowcode:page:write', ['lowcode:page:write'])).toBe(true)
    expect(canAccessLowcodeRoute(true, 'lowcode:page:read', ['lowcode:form:read'])).toBe(false)
  })

  it('权限集为空时 fail-closed', () => {
    expect(canAccessLowcodeRoute(true, 'lowcode:page:read', [])).toBe(false)
  })

  it('通用路由权限在权限未加载、集合为空或未命中时 fail-closed', () => {
    expect(canAccessRoute('system:user:list', ['system:user:list'], true)).toBe(true)
    expect(canAccessRoute('system:user:list', ['system:user:list'], false)).toBe(false)
    expect(canAccessRoute('system:user:list', [], true)).toBe(false)
    expect(canAccessRoute('system:user:list', ['system:user:delete'], true)).toBe(false)
    expect(canAccessRoute('', [], false)).toBe(true)
  })
})
