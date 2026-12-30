/**
 * 视图注册表键集合快照测试（FE-045 W0）
 * ------------------------------------------------------------------
 * 锁定后端菜单 component 可解析的全部键集合与历史别名，避免中台路由注册表
 * 重构时无意增删菜单入口或改变懒加载边界。
 */
import { describe, expect, it } from 'vitest'
import { VIEW_REGISTRY as LEGACY_VIEW_REGISTRY } from '@/router/dynamic'
import { VIEW_REGISTRY } from '@/router/viewRegistry'

/** 重构前的完整键集合（排序后），作为等价性基线 */
const EXPECTED_KEYS = [
  'dashboard/index',
  'data/chart/index',
  'data/document/index',
  'data/file-share/index',
  'integration/connector/index',
  'iot/device-rule/index',
  'iot/device/index',
  'knowledge/chat/index',
  'knowledge/document/index',
  'knowledge/search/index',
  'knowledge/space/index',
  'lowcode/data-model/index',
  'lowcode/form-designer/index',
  'lowcode/form/index',
  'lowcode/package/index',
  'lowcode/page-designer/index',
  'lowcode/page/index',
  'lowcode/render',
  'monitor/api-call-log/index',
  'monitor/audit/index',
  'monitor/business-log/index',
  'monitor/dashboard/index',
  'monitor/loginlog/index',
  'monitor/online/index',
  'monitor/operations/index',
  'monitor/runtime-log/index',
  'monitor/session/index',
  'office/approval/index',
  'office/bindings/index',
  'office/calendar/index',
  'office/config/index',
  'office/console/index',
  'office/document/index',
  'office/meeting-room/index',
  'office/message/index',
  'office/notify/index',
  'office/organization/index',
  'profile/index',
  'system/auth-config/index',
  'system/auth/index',
  'system/capability/index',
  'system/config/index',
  'system/database/index',
  'system/dept/index',
  'system/dict/index',
  'system/generator/index',
  'system/job/index',
  'system/job/query',
  'system/masking/index',
  'system/menu/index',
  'system/oauth2-clients/index',
  'system/open-app/index',
  'system/role/index',
  'system/security/index',
  'system/sso/index',
  'system/tenant-package/index',
  'system/tenant/index',
  'system/user/index',
  'workflow/definition/index',
  'workflow/designer/index',
  'workflow/monitor/index',
]

describe('VIEW_REGISTRY 基线快照', () => {
  it('聚合注册表与旧 dynamic 导出为同一对象', () => {
    expect(LEGACY_VIEW_REGISTRY).toBe(VIEW_REGISTRY)
  })

  it('键集合与基线逐项一致且每项均为异步加载器', () => {
    const actualKeys = Object.keys(VIEW_REGISTRY).sort()

    expect(actualKeys).toEqual(EXPECTED_KEYS)
    for (const key of actualKeys) {
      expect(typeof VIEW_REGISTRY[key], key).toBe('function')
    }
  })

  it('保留历史菜单别名与低代码渲染入口', () => {
    expect(Object.keys(VIEW_REGISTRY)).toEqual(
      expect.arrayContaining(['system/auth-config/index', 'system/oauth2-clients/index', 'lowcode/render']),
    )
  })
})
