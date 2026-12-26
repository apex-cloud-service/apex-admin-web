/**
 * 版本历史抽屉测试
 * ------------------------------------------------------------------
 * 覆盖：
 * - 打开时按类型加载发布历史列表
 * - 查看快照（只读展示 schemaJson）
 * - 版本差异对比（from/to -> path 变更列表）
 * - 回滚二次确认、调用接口、抛出 rolled-back 并刷新列表
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  listFormReleases: vi.fn(),
  listPageReleases: vi.fn(),
  getFormRelease: vi.fn(),
  getPageRelease: vi.fn(),
  diffFormReleases: vi.fn(),
  diffPageReleases: vi.fn(),
  rollbackFormSchema: vi.fn(),
  rollbackPageSchema: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  confirm: vi.fn().mockResolvedValue('confirm'),
}))

vi.mock('@/api/lowcode', () => ({
  listFormReleases: mocks.listFormReleases,
  listPageReleases: mocks.listPageReleases,
  getFormRelease: mocks.getFormRelease,
  getPageRelease: mocks.getPageRelease,
  diffFormReleases: mocks.diffFormReleases,
  diffPageReleases: mocks.diffPageReleases,
  rollbackFormSchema: mocks.rollbackFormSchema,
  rollbackPageSchema: mocks.rollbackPageSchema,
}))
vi.mock('element-plus', () => ({
  ElMessage: { success: mocks.success, error: mocks.error, warning: vi.fn() },
  ElMessageBox: { confirm: mocks.confirm },
}))

import ReleaseHistoryDrawer from '../components/ReleaseHistoryDrawer.vue'

/** 下拉桩：支持 data-testid / placeholder 透传与 v-model */
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: { modelValue: { type: [String, Number], default: '' } },
  emits: ['update:modelValue'],
  setup(_, { slots }) {
    return () => h('div', { class: 'el-select-stub' }, slots.default?.())
  },
})

/** 输入桩：支持 modelValue 透传 */
const ElInputStub = defineComponent({
  name: 'ElInput',
  props: { modelValue: { type: String, default: '' } },
  setup(props) {
    return () => h('textarea', { class: 'el-input-stub', value: props.modelValue })
  },
})

const STUBS = {
  'el-drawer': {
    props: ['modelValue', 'title'],
    template: '<div v-if="modelValue" class="drawer-stub"><slot /></div>',
  },
  'el-empty': { template: '<div class="empty-stub" />' },
  'el-tag': { template: '<span><slot /></span>' },
  'el-button': { template: '<button><slot /></button>' },
  'el-select': ElSelectStub,
  'el-option': { props: ['label'], template: '<span />' },
  'el-divider': { template: '<div><slot /></div>' },
  'el-dialog': {
    props: ['modelValue', 'title'],
    template: '<div v-if="modelValue" class="dialog-stub"><slot /></div>',
  },
  'el-input': ElInputStub,
}

const RELEASES = [
  {
    releaseVersion: 3,
    status: 'ACTIVE',
    publishedBy: 'admin',
    publishedTime: '2026-12-25 10:00:00',
    createTime: '2026-12-25 10:00:00',
  },
  {
    releaseVersion: 2,
    status: 'ROLLED_BACK',
    publishedBy: 'admin',
    publishedTime: '2026-12-24 10:00:00',
    createTime: '2026-12-24 10:00:00',
  },
]

/** 挂载抽屉 */
function mountDrawer(props: Record<string, unknown> = {}) {
  return mount(ReleaseHistoryDrawer, {
    props: { modelValue: true, type: 'form', schemaId: 7, schemaName: '客户表单', ...props },
    global: { stubs: STUBS },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.listFormReleases.mockResolvedValue(RELEASES)
  mocks.listPageReleases.mockResolvedValue(RELEASES)
  mocks.confirm.mockResolvedValue('confirm')
})

describe('ReleaseHistoryDrawer', () => {
  it('打开时加载表单发布历史并展示版本条目', async () => {
    const wrapper = mountDrawer()
    await flushPromises()
    expect(mocks.listFormReleases).toHaveBeenCalledWith(7)
    expect(wrapper.find('[data-testid="release-item-3"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="release-item-2"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('线上生效')
    expect(wrapper.text()).toContain('已回滚')
  })

  it('页面类型调用页面发布历史接口', async () => {
    mountDrawer({ type: 'page', schemaId: 8 })
    await flushPromises()
    expect(mocks.listPageReleases).toHaveBeenCalledWith(8)
    expect(mocks.listFormReleases).not.toHaveBeenCalled()
  })

  it('查看快照调用快照接口并只读展示格式化 JSON', async () => {
    mocks.getFormRelease.mockResolvedValue({
      releaseVersion: 3,
      status: 'ACTIVE',
      schemaJson: '{"title":"客户表单","form":[]}',
    })
    const wrapper = mountDrawer()
    await flushPromises()
    await wrapper.find('[data-testid="release-snapshot-btn-3"]').trigger('click')
    await flushPromises()
    expect(mocks.getFormRelease).toHaveBeenCalledWith(7, 3)
    const textarea = wrapper.find('[data-testid="release-snapshot-text"]')
    expect(textarea.exists()).toBe(true)
    expect((textarea.element as HTMLTextAreaElement).value).toContain('"title": "客户表单"')
  })

  it('选择 from/to 后对比版本并展示路径变更列表', async () => {
    mocks.diffFormReleases.mockResolvedValue({
      fromVersion: 2,
      toVersion: 3,
      changes: [{ path: 'form[0].label', changeType: 'UPDATE', from: '旧', to: '新' }],
    })
    const wrapper = mountDrawer()
    await flushPromises()
    const selects = wrapper.findAllComponents(ElSelectStub)
    const fromSelect = selects.find((item) => item.attributes('placeholder') === '起始版本')
    const toSelect = selects.find((item) => item.attributes('placeholder') === '目标版本')
    fromSelect!.vm.$emit('update:modelValue', 2)
    toSelect!.vm.$emit('update:modelValue', 3)
    await flushPromises()
    await wrapper.find('[data-testid="release-diff-btn"]').trigger('click')
    await flushPromises()
    expect(mocks.diffFormReleases).toHaveBeenCalledWith(7, 2, 3)
    const result = wrapper.find('[data-testid="release-diff-result"]')
    expect(result.exists()).toBe(true)
    expect(result.text()).toContain('form[0].label')
    expect(result.text()).toContain('UPDATE')
  })

  it('回滚经二次确认后调用接口、抛出 rolled-back 并刷新历史', async () => {
    mocks.rollbackFormSchema.mockResolvedValue({ id: 7, code: 'customer_form', status: 1, releaseVersion: 4 })
    const wrapper = mountDrawer()
    await flushPromises()
    await wrapper.find('[data-testid="release-rollback-btn-2"]').trigger('click')
    await flushPromises()
    expect(mocks.confirm).toHaveBeenCalledWith(expect.stringContaining('v2'), '回滚确认', { type: 'warning' })
    expect(mocks.rollbackFormSchema).toHaveBeenCalledWith(7, 2)
    expect(mocks.success).toHaveBeenCalledWith('已回滚到版本 v2')
    expect(wrapper.emitted('rolled-back')).toEqual([[{ id: 7, code: 'customer_form', status: 1, releaseVersion: 4 }]])
    expect(mocks.listFormReleases).toHaveBeenCalledTimes(2)
  })

  it('取消回滚确认时不调用回滚接口', async () => {
    mocks.confirm.mockRejectedValueOnce('cancel')
    const wrapper = mountDrawer()
    await flushPromises()
    await wrapper.find('[data-testid="release-rollback-btn-2"]').trigger('click')
    await flushPromises()
    expect(mocks.rollbackFormSchema).not.toHaveBeenCalled()
    expect(wrapper.emitted('rolled-back')).toBeUndefined()
  })
})
