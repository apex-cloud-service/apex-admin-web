/**
 * 权限常量与后端契约一致性测试
 * ------------------------------------------------------------------
 * 覆盖：权限码管理按钮的常量必须与后端 `@RequirePermission` 完全一致。
 * 曾出现前端写 `system:auth:permission:*`、后端为 `system:permission:*` 的错配，
 * 导致持有正确权限的用户看不到按钮；此测试锁定该映射，防止再次漂移。
 */
import { describe, expect, it } from 'vitest'
import { PERMISSIONS } from '../permissions'

describe('权限常量与后端契约', () => {
  it('权限码管理按钮使用后端实际动作名（create/update/remove）', () => {
    // 后端 AuthorizationHandler 的注解值：create:400 / update:446 / remove:492
    expect(PERMISSIONS.system.auth_permission_create).toBe('system:permission:create')
    expect(PERMISSIONS.system.auth_permission_edit).toBe('system:permission:update')
    expect(PERMISSIONS.system.auth_permission_delete).toBe('system:permission:remove')
  })

  it('不得出现后端不存在的 system:auth:permission 前缀', () => {
    const values: string[] = Object.values(PERMISSIONS.system).map((v) => String(v))
    expect(values.some((v) => v.startsWith('system:auth:permission'))).toBe(false)
  })

  it('lowcode 域 10 个权限码与后端 LowCodeRouter 一致', () => {
    const expected = [
      'lowcode:form:read',
      'lowcode:form:create',
      'lowcode:form:update',
      'lowcode:form:delete',
      'lowcode:form:publish',
      'lowcode:page:read',
      'lowcode:page:create',
      'lowcode:page:update',
      'lowcode:page:delete',
      'lowcode:page:publish',
    ].sort()
    expect(Object.values(PERMISSIONS.lowcode).map(String).sort()).toEqual(expected)
  })
})
