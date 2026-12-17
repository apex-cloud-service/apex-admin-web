/**
 * 登录日志页迁移等价性测试（FE-034 W3 试点页 1）
 * ------------------------------------------------------------------
 * 该页由手写列表页迁移为 schema + ProPage 渲染。本测试锁定「行为等价」，
 * 防止迁移引入的静默退化——尤其是分页口径换算这一处。
 *
 * 断言重点：
 *   1. schema 形状与迁移前页面一致（列顺序、列标题、筛选项、状态映射）
 *   2. **只读页不渲染新增按钮**（迁移前手写页就没有新增；默认工具栏含新增，
 *      若未显式覆盖会出现点了无反应的死按钮）
 *   3. 分页参数确实按 page/size 发给后端，且不残留 pageNum/pageSize
 *   4. 空字符串筛选条件被转为 undefined（迁移前 `query.username || undefined` 语义）
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const listLoginLogs = vi.fn()

vi.mock('@/api/monitor', () => ({
  listLoginLogs: (...args: unknown[]) => listLoginLogs(...args),
}))

import LoginLogPage from '@/views/monitor/loginlog/index.vue'

const STUBS = {
  'el-card': { template: '<div><slot /></div>' },
  'el-table': true,
  'el-table-column': true,
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { template: '<div><slot /></div>' },
  'el-dialog': { template: '<div><slot /></div>' },
  'el-button': { template: '<button><slot /></button>' },
  'el-tag': { template: '<span><slot /></span>' },
  'el-select': { template: '<div><slot /></div>' },
  'el-option': { template: '<div />' },
  'el-input': { template: '<input />' },
  'el-pagination': true,
}

function mountPage() {
  return mount(LoginLogPage, { global: { stubs: STUBS } })
}

/** 取页面传给渲染器的 schema（ProPage 的 schema prop） */
function schemaOf(wrapper: ReturnType<typeof mountPage>) {
  const proPage = wrapper.findComponent({ name: 'ProPage' })
  return proPage.props('schema') as Record<string, unknown> & {
    columns: { prop: string; label: string; format?: string }[]
    search?: { prop: string; label: string; control: string }[]
    form: unknown[]
    rowActions: unknown[]
    toolbar?: { key: string }[]
    api: { page: (p: Record<string, unknown>) => Promise<unknown> }
    mapPageParams?: (b: Record<string, unknown>) => Record<string, unknown>
  }
}

beforeEach(() => {
  listLoginLogs.mockReset()
  listLoginLogs.mockResolvedValue({ list: [], total: 0 })
})

describe('登录日志页（迁移后）', () => {
  it('列顺序与迁移前一致：ID → 账号 → IP → 结果 → 信息 → 登录时间', () => {
    const wrapper = mountPage()
    const props = schemaOf(wrapper).columns.map((c) => c.prop)
    expect(props).toEqual(['id', 'username', 'ip', 'status', 'message', 'loginTime'])
  })

  it('结果列走 status 格式渲染（迁移前是手写 el-tag 分支）', () => {
    const wrapper = mountPage()
    const statusCol = schemaOf(wrapper).columns.find((c) => c.prop === 'status')
    expect(statusCol?.format).toBe('status')
  })

  it('筛选项与迁移前一致：账号（模糊输入）+ 结果（下拉）', () => {
    const wrapper = mountPage()
    const search = schemaOf(wrapper).search ?? []
    expect(search.map((s) => s.prop)).toEqual(['username', 'status'])
    expect(search.find((s) => s.prop === 'username')?.control).toBe('input')
    expect(search.find((s) => s.prop === 'status')?.control).toBe('select')
  })

  it('只读页：无表单项、无行操作', () => {
    const wrapper = mountPage()
    const schema = schemaOf(wrapper)
    expect(schema.form).toEqual([])
    expect(schema.rowActions).toEqual([])
  })

  it('只读页不渲染「新增」按钮（避免点了无反应的死按钮）', () => {
    const wrapper = mountPage()
    const texts = wrapper.findAll('button').map((b) => b.text())
    expect(texts).not.toContain('新增')
    expect(texts).toContain('刷新')
  })

  it('挂载即按 page/size 拉取第一页，且不发送 pageNum/pageSize', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(listLoginLogs).toHaveBeenCalled()
    const arg = listLoginLogs.mock.calls[0][0] as Record<string, unknown>
    expect(arg.page).toBe(1)
    expect(arg.size).toBe(20)
    expect(arg).not.toHaveProperty('pageNum')
    expect(arg).not.toHaveProperty('pageSize')
    // 未填筛选条件时不应传空串
    expect(arg.username).toBeUndefined()
    expect(arg.status).toBeUndefined()
    expect(wrapper.exists()).toBe(true)
  })

  it('mapPageParams 输出 page/size 且不残留原字段', () => {
    const wrapper = mountPage()
    const mapped = schemaOf(wrapper).mapPageParams?.({ pageNum: 4, pageSize: 50 })
    expect(mapped).toEqual({ page: 4, size: 50 })
    expect(mapped).not.toHaveProperty('pageNum')
  })

  it('api.page 读取的是换名后的 page/size（读 pageNum 会得到 NaN）', async () => {
    const wrapper = mountPage()
    const schema = schemaOf(wrapper)
    listLoginLogs.mockClear()

    const mapped = schema.mapPageParams?.({ pageNum: 2, pageSize: 10 }) ?? {}
    await schema.api.page({ ...mapped, username: 'admin', status: '' })

    const arg = listLoginLogs.mock.calls[0][0] as Record<string, unknown>
    expect(arg.page).toBe(2)
    expect(arg.size).toBe(10)
    expect(Number(arg.page)).not.toBeNaN()
    // 空串 status 转为 undefined
    expect(arg.status).toBeUndefined()
    expect(arg.username).toBe('admin')
  })

  it('status 为字符串 "0" 时正确转为数字 0（下拉可能回传字符串）', async () => {
    const wrapper = mountPage()
    const schema = schemaOf(wrapper)
    listLoginLogs.mockClear()

    await schema.api.page({ page: 1, size: 20, status: '0' })
    const arg = listLoginLogs.mock.calls[0][0] as Record<string, unknown>
    expect(arg.status).toBe(0)
    expect(typeof arg.status).toBe('number')
  })
})
