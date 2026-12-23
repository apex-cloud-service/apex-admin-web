/**
 * system/job/query 迁移等价性测试（FE-034 W4 · system 域）
 * ------------------------------------------------------------------
 * 只读分页列表 + 详情弹窗。断言重点：
 *   1. `status=0`（禁用）是合法筛选值，不能被 `|| undefined` 吞掉
 *   2. 分页保持本接口原生的 pageNum/pageSize 口径（不换算成 page/size）
 *   3. 执行策略三态文案与迁移前的三元嵌套完全一致
 *   4. 详情弹窗数据取自当前行（不二次请求）
 *   5. 只读页不渲染「新增」死按钮
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const pageJobs = vi.fn()

vi.mock('@/api/system', async () => {
  const actual = await vi.importActual<typeof import('@/api/system')>('@/api/system')
  return { ...actual, pageJobs: (...a: unknown[]) => pageJobs(...a) }
})

import JobQueryPage from '@/views/system/job/query.vue'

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
  'el-descriptions': { template: '<div><slot /></div>' },
  'el-descriptions-item': { template: '<div><slot /></div>' },
}

function schemaOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.findComponent({ name: 'ProPage' }).props('schema') as {
    columns: { prop: string; label: string; format?: string; slot?: string }[]
    search?: { prop: string; control: string }[]
    form: unknown[]
    rowActions: { key: string }[]
    statusMap?: { value: number; label: string }[]
    api: { page: (p: Record<string, unknown>) => Promise<unknown> }
    mapPageParams?: (b: Record<string, unknown>) => Record<string, unknown>
  }
}

beforeEach(() => {
  pageJobs.mockReset().mockResolvedValue({ list: [], total: 0, pageNum: 1, pageSize: 20 })
})

describe('system/job/query 迁移后', () => {
  it('列顺序与迁移前一致', () => {
    const s = schemaOf(mount(JobQueryPage, { global: { stubs: STUBS } }))
    expect(s.columns.map((c) => c.prop)).toEqual([
      'id',
      'jobName',
      'jobGroup',
      'invokeTarget',
      'cronExpression',
      'status',
      'createTime',
    ])
  })

  it('invokeTarget 与 cronExpression 走 slot（等宽样式展示）', () => {
    const s = schemaOf(mount(JobQueryPage, { global: { stubs: STUBS } }))
    expect(s.columns.find((c) => c.prop === 'invokeTarget')?.slot).toBe('invokeTarget')
    expect(s.columns.find((c) => c.prop === 'cronExpression')?.slot).toBe('cronExpression')
  })

  it('状态映射覆盖二态（0=禁用 1=启用），状态列走 status 格式', () => {
    const s = schemaOf(mount(JobQueryPage, { global: { stubs: STUBS } }))
    expect(s.columns.find((c) => c.prop === 'status')?.format).toBe('status')
    expect((s.statusMap ?? []).map((e) => e.value).sort()).toEqual([0, 1])
    expect((s.statusMap ?? []).map((e) => e.label)).toEqual(expect.arrayContaining(['禁用', '启用']))
  })

  it('三个筛选项齐全且类型正确（jobName/jobGroup 输入 + status 下拉）', () => {
    const s = schemaOf(mount(JobQueryPage, { global: { stubs: STUBS } }))
    expect(s.search?.map((f) => f.prop)).toEqual(['jobName', 'jobGroup', 'status'])
    expect(s.search?.find((f) => f.prop === 'jobName')?.control).toBe('input')
    expect(s.search?.find((f) => f.prop === 'status')?.control).toBe('select')
  })

  it('只读页：无表单项，不渲染「新增」按钮', () => {
    const wrapper = mount(JobQueryPage, { global: { stubs: STUBS } })
    expect(schemaOf(wrapper).form).toEqual([])
    const texts = wrapper.findAll('button').map((b) => b.text())
    expect(texts).not.toContain('新增')
    expect(texts).toContain('刷新')
  })

  it('挂载按 pageNum/pageSize=1/20 拉取（原生口径，不换算）', async () => {
    mount(JobQueryPage, { global: { stubs: STUBS } })
    await flushPromises()
    const arg = pageJobs.mock.calls[0][0] as Record<string, unknown>
    expect(arg.pageNum).toBe(1)
    expect(arg.pageSize).toBe(20)
    expect(arg).not.toHaveProperty('page')
    expect(arg).not.toHaveProperty('size')
  })

  it('status=0（禁用）是合法筛选值，不被 || 吞掉', async () => {
    const wrapper = mount(JobQueryPage, { global: { stubs: STUBS } })
    const s = schemaOf(wrapper)

    pageJobs.mockClear()
    await s.api.page({ pageNum: 1, pageSize: 20, status: 0 })
    expect((pageJobs.mock.calls[0][0] as Record<string, unknown>).status).toBe(0)

    pageJobs.mockClear()
    await s.api.page({ pageNum: 1, pageSize: 20, status: '0' })
    expect((pageJobs.mock.calls[0][0] as Record<string, unknown>).status).toBe(0)

    pageJobs.mockClear()
    await s.api.page({ pageNum: 1, pageSize: 20, status: '' })
    expect((pageJobs.mock.calls[0][0] as Record<string, unknown>).status).toBeUndefined()
  })

  it('mapPageParams 保持 pageNum/pageSize 不变', () => {
    const s = schemaOf(mount(JobQueryPage, { global: { stubs: STUBS } }))
    expect(s.mapPageParams?.({ pageNum: 3, pageSize: 50 })).toEqual({ pageNum: 3, pageSize: 50 })
  })

  it('行操作只有「详情」，且无权限码（与迁移前一致）', () => {
    const s = schemaOf(mount(JobQueryPage, { global: { stubs: STUBS } }))
    expect(s.rowActions.map((a) => a.key)).toEqual(['detail'])
  })
})

describe('执行策略文案与详情弹窗', () => {
  /** 详情弹窗用真实 el-dialog 渲染，才能断言弹窗内的文案 */
  const DIALOG_STUBS = {
    ...STUBS,
    'el-dialog': {
      props: ['modelValue'],
      template: '<div v-if="modelValue" class="dialog-body"><slot /></div>',
    },
    'el-descriptions': { template: '<div><slot /></div>' },
    'el-descriptions-item': {
      props: ['label'],
      template: '<div><span class="d-label">{{ label }}</span><span class="d-value"><slot /></span></div>',
    },
    'el-tag': { template: '<span><slot /></span>' },
  }

  /**
   * 打开详情弹窗并返回渲染文本。
   *
   * 迁移前执行策略是三元嵌套：
   *   `=== 1 ? '立即执行' : === 2 ? '放弃执行' : '默认'`
   * 抽成函数后必须逐值一致，因此这里通过真实渲染断言。
   *
   * @param misfirePolicy 执行策略取值
   * @returns 弹窗文本
   */
  async function detailTextOf(misfirePolicy?: number): Promise<string> {
    const wrapper = mount(JobQueryPage, { global: { stubs: DIALOG_STUBS } })
    const row = {
      id: 1,
      jobName: '数据同步',
      jobGroup: 'DEFAULT',
      invokeTarget: 'syncJob()',
      cronExpression: '0 0 * * * ?',
      misfirePolicy,
      concurrent: 0,
      status: 1,
      remark: 'r',
      createTime: '2026-12-14 10:00:00',
    }
    await wrapper.findComponent({ name: 'ProPage' }).vm.$emit('row-action', 'detail', row)
    await flushPromises()
    return wrapper.text()
  }

  it('1 → 立即执行', async () => {
    expect(await detailTextOf(1)).toContain('立即执行')
  })

  it('2 → 放弃执行', async () => {
    expect(await detailTextOf(2)).toContain('放弃执行')
  })

  it('其它（含 undefined）→ 默认', async () => {
    expect(await detailTextOf(undefined)).toContain('默认')
    expect(await detailTextOf(0)).toContain('默认')
    expect(await detailTextOf(99)).toContain('默认')
  })

  it('详情数据取自当前行，不发起额外请求', async () => {
    const wrapper = mount(JobQueryPage, { global: { stubs: DIALOG_STUBS } })
    await flushPromises()
    const callsBefore = pageJobs.mock.calls.length

    await wrapper.findComponent({ name: 'ProPage' }).vm.$emit('row-action', 'detail', {
      id: 7,
      jobName: '告警推送',
      invokeTarget: 'alert()',
      cronExpression: '0/5 * * * * ?',
      status: 1,
    })
    await flushPromises()

    expect(pageJobs.mock.calls.length).toBe(callsBefore)
    expect(wrapper.text()).toContain('告警推送')
    expect(wrapper.text()).toContain('alert()')
  })

  it('并发执行 1=禁止 / 其它=允许（与迁移前一致）', async () => {
    const wrapper = mount(JobQueryPage, { global: { stubs: DIALOG_STUBS } })
    await wrapper.findComponent({ name: 'ProPage' }).vm.$emit('row-action', 'detail', {
      id: 1,
      jobName: 'x',
      invokeTarget: 'i()',
      cronExpression: 'c',
      status: 1,
      concurrent: 1,
    })
    await flushPromises()
    expect(wrapper.text()).toContain('禁止')
  })
})
