/**
 * monitor 域 W4 迁移页等价性测试
 * ------------------------------------------------------------------
 * 覆盖三页：`audit`（纯只读）、`api-call-log`（只读 + 两处列 slot）、
 * `online`（只读 + 自定义强退动作 + 无搜索区）。
 *
 * 断言重点（都是迁移时容易静默出错的地方）：
 *   1. `page/size` 口径换算正确，且不残留 `pageNum/pageSize`
 *   2. 整型状态 0 不会被 `||` 吞掉（api-call-log 的 status=0 是「成功」）
 *   3. 只读页不渲染「新增」死按钮
 *   4. `online` 的强退用自定义键 `revoke`，避开渲染器内置 `delete` 语义
 *   5. `unit` 字段正确渲染 `123ms`，空值渲染 `-` 而非 `--ms`
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const listAuditLogs = vi.fn()
const listApiCallLogs = vi.fn()
const listOnlineUsers = vi.fn()

vi.mock('@/api/monitor', async () => {
  const actual = await vi.importActual<typeof import('@/api/monitor')>('@/api/monitor')
  return {
    ...actual,
    listAuditLogs: (...a: unknown[]) => listAuditLogs(...a),
    listApiCallLogs: (...a: unknown[]) => listApiCallLogs(...a),
    listOnlineUsers: (...a: unknown[]) => listOnlineUsers(...a),
  }
})

vi.mock('@/api/user', () => ({
  revokeUserSessions: () => Promise.resolve(),
}))

import AuditPage from '@/views/monitor/audit/index.vue'
import ApiCallLogPage from '@/views/monitor/api-call-log/index.vue'
import OnlinePage from '@/views/monitor/online/index.vue'
import ProTable from '@/components/pro/ProTable.vue'

const STUBS = {
  'el-card': { template: '<div><slot /></div>' },
  'el-table': true,
  'el-table-column': true,
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { template: '<div><slot /></div>' },
  'el-button': { template: '<button><slot /></button>' },
  'el-tag': { template: '<span><slot /></span>' },
  'el-select': { template: '<div><slot /></div>' },
  'el-option': { template: '<div />' },
  'el-input': { template: '<input />' },
  'el-pagination': true,
  'el-dialog': { template: '<div><slot /></div>' },
}

interface SchemaShape {
  columns: { prop: string; label: string; format?: string; unit?: string; slot?: string }[]
  search?: unknown[]
  form: unknown[]
  rowActions: { key: string }[]
  toolbar?: { key: string }[]
  api: { page: (p: Record<string, unknown>) => Promise<unknown> }
  mapPageParams?: (b: Record<string, unknown>) => Record<string, unknown>
}

function schemaOf(wrapper: ReturnType<typeof mount>): SchemaShape {
  return wrapper.findComponent({ name: 'ProPage' }).props('schema') as SchemaShape
}

beforeEach(() => {
  listAuditLogs.mockReset().mockResolvedValue({ list: [], total: 0 })
  listApiCallLogs.mockReset().mockResolvedValue({ list: [], total: 0 })
  listOnlineUsers.mockReset().mockResolvedValue({ list: [], total: 0 })
})

describe('monitor/audit（纯只读）', () => {
  it('列顺序与迁移前一致', () => {
    const s = schemaOf(mount(AuditPage, { global: { stubs: STUBS } }))
    expect(s.columns.map((c) => c.prop)).toEqual([
      'id',
      'operatorName',
      'module',
      'operationType',
      'description',
      'requestUrl',
      'status',
      'duration',
      'createTime',
    ])
  })

  it('状态列 status 格式 + 耗时列带 ms 单位', () => {
    const s = schemaOf(mount(AuditPage, { global: { stubs: STUBS } }))
    expect(s.columns.find((c) => c.prop === 'status')?.format).toBe('status')
    expect(s.columns.find((c) => c.prop === 'duration')?.unit).toBe('ms')
  })

  it('只读页：无表单、无行操作、无「新增」按钮', () => {
    const wrapper = mount(AuditPage, { global: { stubs: STUBS } })
    const s = schemaOf(wrapper)
    expect(s.form).toEqual([])
    expect(s.rowActions).toEqual([])
    const texts = wrapper.findAll('button').map((b) => b.text())
    expect(texts).not.toContain('新增')
    expect(texts).toContain('刷新')
  })

  it('挂载按 page/size 拉取，空筛选转 undefined', async () => {
    mount(AuditPage, { global: { stubs: STUBS } })
    await flushPromises()
    const arg = listAuditLogs.mock.calls[0][0] as Record<string, unknown>
    expect(arg.page).toBe(1)
    expect(arg.size).toBe(20)
    expect(arg).not.toHaveProperty('pageNum')
    expect(arg.module).toBeUndefined()
    expect(arg.operatorName).toBeUndefined()
  })
})

describe('monitor/api-call-log（只读 + 列 slot）', () => {
  it('错误列与调用时间列走 slot（渲染器无此语义）', () => {
    const s = schemaOf(mount(ApiCallLogPage, { global: { stubs: STUBS } }))
    expect(s.columns.find((c) => c.prop === 'errorMsg')?.slot).toBe('error')
    expect(s.columns.find((c) => c.prop === 'callTime')?.slot).toBe('callTime')
  })

  it('耗时列带 ms 单位；状态列为 status 格式', () => {
    const s = schemaOf(mount(ApiCallLogPage, { global: { stubs: STUBS } }))
    expect(s.columns.find((c) => c.prop === 'executionTime')?.unit).toBe('ms')
    expect(s.columns.find((c) => c.prop === 'status')?.format).toBe('status')
  })

  it('status=0（成功）不会被 || 吞成 undefined', async () => {
    const wrapper = mount(ApiCallLogPage, { global: { stubs: STUBS } })
    const s = schemaOf(wrapper)
    listApiCallLogs.mockClear()

    await s.api.page({ page: 1, size: 20, status: 0 })
    let arg = listApiCallLogs.mock.calls[0][0] as Record<string, unknown>
    expect(arg.status).toBe(0)

    listApiCallLogs.mockClear()
    await s.api.page({ page: 1, size: 20, status: '0' })
    arg = listApiCallLogs.mock.calls[0][0] as Record<string, unknown>
    expect(arg.status).toBe(0)

    listApiCallLogs.mockClear()
    await s.api.page({ page: 1, size: 20, status: '' })
    arg = listApiCallLogs.mock.calls[0][0] as Record<string, unknown>
    expect(arg.status).toBeUndefined()
  })

  it('四个筛选项齐全（serviceName/status/traceId/path）', () => {
    const s = schemaOf(mount(ApiCallLogPage, { global: { stubs: STUBS } }))
    expect(s.search).toHaveLength(4)
  })
})

describe('monitor/online（只读 + 自定义强退）', () => {
  it('无搜索区（schema.search 为空）', () => {
    const s = schemaOf(mount(OnlinePage, { global: { stubs: STUBS } }))
    expect(s.search).toEqual([])
  })

  it('强退用自定义键 revoke，避开渲染器内置 delete 语义', () => {
    const s = schemaOf(mount(OnlinePage, { global: { stubs: STUBS } }))
    const keys = s.rowActions.map((a) => a.key)
    expect(keys).toContain('revoke')
    expect(keys).not.toContain('delete')
  })

  it('最后心跳列走 datetime 格式', () => {
    const s = schemaOf(mount(OnlinePage, { global: { stubs: STUBS } }))
    expect(s.columns.find((c) => c.prop === 'lastHeartbeatTime')?.format).toBe('datetime')
  })

  it('挂载按 page/size 拉取且无筛选参数', async () => {
    mount(OnlinePage, { global: { stubs: STUBS } })
    await flushPromises()
    const arg = listOnlineUsers.mock.calls[0][0] as Record<string, unknown>
    expect(arg.page).toBe(1)
    expect(arg.size).toBe(20)
    expect(Object.keys(arg).sort()).toEqual(['page', 'size'])
  })
})

describe('ProTable unit 渲染', () => {
  function mountTable(unit: string, rows: Record<string, unknown>[]) {
    return mount(ProTable, {
      props: {
        columns: [{ prop: 'value', label: '值', unit }],
        rows,
        loading: false,
        statusProp: 'status',
        statusOnValue: 1,
      },
      global: { stubs: { 'el-table': true, 'el-table-column': true } },
    })
  }

  it('unitText：数值加单位，0 也是合法值', () => {
    const vm = mountTable('ms', []).vm as unknown as {
      unitText: (v: unknown, u: string) => string
    }
    expect(vm.unitText(123, 'ms')).toBe('123ms')
    // 0 必须渲染为 0ms，不能当作空值
    expect(vm.unitText(0, 'ms')).toBe('0ms')
  })

  it('unitText：空值渲染 - 而非 --ms', () => {
    const vm = mountTable('ms', []).vm as unknown as {
      unitText: (v: unknown, u: string) => string
    }
    expect(vm.unitText(null, 'ms')).toBe('-')
    expect(vm.unitText(undefined, 'ms')).toBe('-')
    expect(vm.unitText('', 'ms')).toBe('-')
  })
})
