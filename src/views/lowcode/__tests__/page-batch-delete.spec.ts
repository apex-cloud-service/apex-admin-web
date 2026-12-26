/**
 * 页面列表多选批量删除测试
 * ------------------------------------------------------------------
 * 覆盖：
 * - ProPage 多选开关（prop/schema）透传 ProTable，转发 selection-change 并通过
 *   toolbar-extra slot 暴露 selectedRows 与 clearSelection
 * - 页面列表启用多选，批量删除仅删除草稿行，跳过非草稿行并汇总失败项，完成后刷新列表
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  fetchList: vi.fn().mockResolvedValue(undefined),
  listPageSchemas: vi.fn(),
  createPageSchema: vi.fn(),
  updatePageSchema: vi.fn(),
  deletePageSchema: vi.fn(),
  publishPageSchema: vi.fn(),
  unpublishPageSchema: vi.fn(),
  clonePageSchema: vi.fn(),
  listLowcodeTemplates: vi.fn(),
  showError: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  confirm: vi.fn().mockResolvedValue('confirm'),
}))

vi.mock('@/api/lowcode', () => ({
  listPageSchemas: mocks.listPageSchemas,
  createPageSchema: mocks.createPageSchema,
  updatePageSchema: mocks.updatePageSchema,
  deletePageSchema: mocks.deletePageSchema,
  publishPageSchema: mocks.publishPageSchema,
  unpublishPageSchema: mocks.unpublishPageSchema,
  clonePageSchema: mocks.clonePageSchema,
  listLowcodeTemplates: mocks.listLowcodeTemplates,
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: mocks.push }) }))
vi.mock('@/utils/request', () => ({ showError: mocks.showError }))
vi.mock('element-plus', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: mocks.error },
  ElMessageBox: { confirm: mocks.confirm },
}))

import PageListPage from '../page/index.vue'
import ProPage from '@/components/pro/ProPage.vue'

/** 列表页测试可注入的勾选状态（模拟 ProPage 的 toolbar-extra slot 上下文） */
const slotState = reactive<{
  selectedRows: Array<Record<string, unknown>>
  clearSelection: () => void
}>({
  selectedRows: [],
  clearSelection: () => {},
})

/** ProPage 桩：暴露 fetchList 并渲染 toolbar-extra slot */
const ProPageStub = defineComponent({
  name: 'ProPage',
  props: {
    schema: { type: Object, required: true },
  },
  emits: ['row-action', 'toolbar', 'selection-change'],
  setup(_, { slots, expose }) {
    expose({ fetchList: mocks.fetchList })
    return () =>
      h('div', { class: 'pro-page-stub' }, [
        h(
          'div',
          { class: 'toolbar-extra' },
          slots['toolbar-extra']?.({
            selectedRows: slotState.selectedRows,
            clearSelection: slotState.clearSelection,
          }),
        ),
      ])
  },
})

/** ProTable 桩：暴露 clearSelection 并允许测试触发 selection-change */
const ProTableStub = defineComponent({
  name: 'ProTable',
  props: {
    selectable: { type: Boolean, default: false },
    rows: { type: Array, default: () => [] },
  },
  emits: ['selection-change', 'action'],
  setup(_, { expose }) {
    expose({ clearSelection: vi.fn() })
    return () => h('div', { class: 'pro-table-stub' })
  },
})

/** ProPage 其余依赖的轻量桩 */
const PRO_PAGE_STUBS = {
  ProTable: ProTableStub,
  ProSearch: { template: '<div class="pro-search-stub" />' },
  ProForm: { template: '<div class="pro-form-stub" />' },
  Pagination: { template: '<div class="pagination-stub" />' },
  EmptyState: { template: '<div />' },
  'el-card': { template: '<div><slot /></div>' },
  'el-button': { template: '<button><slot /></button>' },
}

/** 页面列表挂载：使用 ProPage 桩渲染 toolbar-extra slot */
function mountPageList() {
  const wrapper = mount(PageListPage, {
    global: {
      stubs: {
        ProPage: ProPageStub,
        'el-dialog': { template: '<div />' },
        'el-button': { template: '<button><slot /></button>' },
        ReleaseHistoryDrawer: { template: '<div />' },
      },
      directives: { permission: {} },
    },
  })
  return { wrapper, proPage: wrapper.findComponent(ProPageStub) }
}

beforeEach(() => {
  vi.clearAllMocks()
  slotState.selectedRows = []
  slotState.clearSelection = vi.fn()
  mocks.fetchList.mockResolvedValue(undefined)
  mocks.listPageSchemas.mockResolvedValue({ list: [], total: 0 })
  mocks.listLowcodeTemplates.mockResolvedValue([])
  mocks.deletePageSchema.mockResolvedValue(undefined)
  mocks.publishPageSchema.mockResolvedValue(undefined)
  mocks.unpublishPageSchema.mockResolvedValue(undefined)
  mocks.confirm.mockResolvedValue('confirm')
})

describe('ProPage 多选能力', () => {
  it('schema.selectable=true 时向 ProTable 透传 selectable 并转发 selection-change', async () => {
    const wrapper = mount(ProPage, {
      props: {
        schema: {
          key: 'selectable-probe',
          title: '探针',
          paginated: false,
          selectable: true,
          columns: [{ prop: 'name', label: '名称' }],
          form: [],
          rowActions: [],
          api: { list: () => Promise.resolve([]) },
        },
      },
      global: { stubs: PRO_PAGE_STUBS },
    })
    await flushPromises()
    const table = wrapper.findComponent(ProTableStub)
    expect(table.props('selectable')).toBe(true)
    table.vm.$emit('selection-change', [{ id: 1 }, { id: 2 }])
    await nextTick()
    expect(wrapper.emitted('selection-change')).toEqual([[[{ id: 1 }, { id: 2 }]]])
    expect((wrapper.vm as unknown as { selectedRows: unknown[] }).selectedRows).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('未声明 selectable 时默认关闭多选', () => {
    const wrapper = mount(ProPage, {
      props: {
        schema: {
          key: 'plain-probe',
          title: '探针',
          paginated: false,
          columns: [{ prop: 'name', label: '名称' }],
          form: [],
          rowActions: [],
          api: { list: () => Promise.resolve([]) },
        },
      },
      global: { stubs: PRO_PAGE_STUBS },
    })
    expect(wrapper.findComponent(ProTableStub).props('selectable')).toBe(false)
  })
})

describe('页面列表批量删除', () => {
  it('schema 启用多选并渲染批量删除按钮', () => {
    const { wrapper, proPage } = mountPageList()
    expect((proPage.props('schema') as { selectable?: boolean }).selectable).toBe(true)
    expect(wrapper.find('[data-testid="page-batch-delete"]').text()).toContain('批量删除')
  })

  it('批量删除已发布页面时先下线再删除，草稿直接删除', async () => {
    const { wrapper } = mountPageList()
    slotState.selectedRows = [
      { id: 1, code: 'draft_a', status: 0 },
      { id: 2, code: 'published_b', status: 1 },
      { id: 3, code: 'draft_c', status: 0 },
    ]
    await nextTick()
    await wrapper.find('[data-testid="page-batch-delete"]').trigger('click')
    await flushPromises()

    expect(mocks.confirm).toHaveBeenCalledWith(expect.stringContaining('3 个页面'), '批量删除确认', expect.any(Object))
    expect(mocks.confirm).toHaveBeenCalledWith(
      expect.stringContaining('1 个已发布页面将先下线再删除'),
      '批量删除确认',
      expect.any(Object),
    )
    expect(mocks.unpublishPageSchema).toHaveBeenCalledTimes(1)
    expect(mocks.unpublishPageSchema).toHaveBeenCalledWith(2)
    expect(mocks.deletePageSchema).toHaveBeenCalledTimes(3)
    expect(mocks.deletePageSchema).toHaveBeenNthCalledWith(1, 1)
    expect(mocks.deletePageSchema).toHaveBeenNthCalledWith(2, 2)
    expect(mocks.deletePageSchema).toHaveBeenNthCalledWith(3, 3)
    expect(mocks.success).toHaveBeenCalledWith('已删除 3 个页面')
    expect(slotState.clearSelection).toHaveBeenCalled()
    expect(mocks.fetchList).toHaveBeenCalled()
  })

  it('部分删除失败时汇总提示失败项并刷新列表', async () => {
    mocks.deletePageSchema.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('boom'))
    const { wrapper } = mountPageList()
    slotState.selectedRows = [
      { id: 1, code: 'draft_a', status: 0 },
      { id: 2, code: 'draft_b', status: 0 },
    ]
    await nextTick()
    await wrapper.find('[data-testid="page-batch-delete"]').trigger('click')
    await flushPromises()
    expect(mocks.warning).toHaveBeenCalledWith('成功删除 1 个，1 个删除失败：draft_b')
    expect(mocks.fetchList).toHaveBeenCalled()
  })

  it('未勾选任何行时不弹确认框也不调用删除接口', async () => {
    const { wrapper } = mountPageList()
    slotState.selectedRows = []
    await nextTick()
    await wrapper.find('[data-testid="page-batch-delete"]').trigger('click')
    await flushPromises()
    expect(mocks.confirm).not.toHaveBeenCalled()
    expect(mocks.deletePageSchema).not.toHaveBeenCalled()
  })

  it('已发布页面下线失败时不继续删除该行并汇总失败项', async () => {
    mocks.unpublishPageSchema.mockRejectedValueOnce(new Error('offline-failed'))
    const { wrapper } = mountPageList()
    slotState.selectedRows = [{ id: 2, code: 'published_b', status: 1 }]
    await nextTick()
    await wrapper.find('[data-testid="page-batch-delete"]').trigger('click')
    await flushPromises()
    expect(mocks.unpublishPageSchema).toHaveBeenCalledWith(2)
    expect(mocks.deletePageSchema).not.toHaveBeenCalled()
    expect(mocks.warning).toHaveBeenCalledWith('成功删除 0 个，1 个删除失败：published_b')
  })

  it('批量发布跳过已发布行并汇总结果', async () => {
    const { wrapper } = mountPageList()
    slotState.selectedRows = [
      { id: 1, code: 'draft_a', status: 0 },
      { id: 2, code: 'published_b', status: 1 },
    ]
    await nextTick()
    await wrapper.find('[data-testid="page-batch-publish"]').trigger('click')
    await flushPromises()
    expect(mocks.confirm).toHaveBeenCalledWith(
      expect.stringContaining('1 个已发布页面将被跳过'),
      '批量发布确认',
      expect.any(Object),
    )
    expect(mocks.publishPageSchema).toHaveBeenCalledTimes(1)
    expect(mocks.publishPageSchema).toHaveBeenCalledWith(1)
    expect(mocks.success).toHaveBeenCalledWith('已发布 1 个页面')
    expect(mocks.fetchList).toHaveBeenCalled()
  })

  it('批量下线仅处理已发布行并汇总结果', async () => {
    const { wrapper } = mountPageList()
    slotState.selectedRows = [
      { id: 1, code: 'draft_a', status: 0 },
      { id: 2, code: 'published_b', status: 1 },
    ]
    await nextTick()
    await wrapper.find('[data-testid="page-batch-unpublish"]').trigger('click')
    await flushPromises()
    expect(mocks.unpublishPageSchema).toHaveBeenCalledTimes(1)
    expect(mocks.unpublishPageSchema).toHaveBeenCalledWith(2)
    expect(mocks.success).toHaveBeenCalledWith('已下线 1 个页面')
    expect(mocks.fetchList).toHaveBeenCalled()
  })

  it('批量下线未选中已发布页面时提示且不调用接口', async () => {
    const { wrapper } = mountPageList()
    slotState.selectedRows = [{ id: 1, code: 'draft_a', status: 0 }]
    await nextTick()
    await wrapper.find('[data-testid="page-batch-unpublish"]').trigger('click')
    await flushPromises()
    expect(mocks.confirm).not.toHaveBeenCalled()
    expect(mocks.unpublishPageSchema).not.toHaveBeenCalled()
    expect(mocks.warning).toHaveBeenCalledWith('仅已发布页面可批量下线')
  })

  it('用户取消确认时不调用删除接口', async () => {
    mocks.confirm.mockRejectedValueOnce(new Error('cancel'))
    const { wrapper } = mountPageList()
    slotState.selectedRows = [{ id: 1, code: 'draft_a', status: 0 }]
    await nextTick()
    await wrapper.find('[data-testid="page-batch-delete"]').trigger('click')
    await flushPromises()
    expect(mocks.deletePageSchema).not.toHaveBeenCalled()
    expect(mocks.fetchList).not.toHaveBeenCalled()
  })
})
