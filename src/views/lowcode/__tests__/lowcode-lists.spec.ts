/**
 * 低代码表单/页面管理列表页测试
 * ------------------------------------------------------------------
 * 覆盖两个列表页：
 * - 渲染 schema 的列、搜索项、行操作、状态映射与后端 API 包装
 * - api.page 将 pageNum/pageSize 映射为 page/size，过滤空筛选值
 * - 自定义行操作：designer 跳转设计器；publish/unpublish 调接口并刷新
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  fetchList: vi.fn().mockResolvedValue(undefined),
  listFormSchemas: vi.fn(),
  createFormSchema: vi.fn(),
  updateFormSchema: vi.fn(),
  deleteFormSchema: vi.fn(),
  publishFormSchema: vi.fn(),
  unpublishFormSchema: vi.fn(),
  listPageSchemas: vi.fn(),
  createPageSchema: vi.fn(),
  updatePageSchema: vi.fn(),
  deletePageSchema: vi.fn(),
  publishPageSchema: vi.fn(),
  unpublishPageSchema: vi.fn(),
  showError: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
}))

vi.mock('@/api/lowcode', () => ({
  listFormSchemas: mocks.listFormSchemas,
  createFormSchema: mocks.createFormSchema,
  updateFormSchema: mocks.updateFormSchema,
  deleteFormSchema: mocks.deleteFormSchema,
  publishFormSchema: mocks.publishFormSchema,
  unpublishFormSchema: mocks.unpublishFormSchema,
  listPageSchemas: mocks.listPageSchemas,
  createPageSchema: mocks.createPageSchema,
  updatePageSchema: mocks.updatePageSchema,
  deletePageSchema: mocks.deletePageSchema,
  publishPageSchema: mocks.publishPageSchema,
  unpublishPageSchema: mocks.unpublishPageSchema,
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: mocks.push }) }))
vi.mock('@/utils/request', () => ({ showError: mocks.showError }))
vi.mock('element-plus', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: mocks.error },
}))

import FormListPage from '../form/index.vue'
import PageListPage from '../page/index.vue'

/** ProPage 桩：暴露 fetchList 并转发 schema */
const ProPageStub = defineComponent({
  name: 'ProPage',
  props: {
    schema: { type: Object, required: true },
  },
  emits: ['row-action'],
  setup(_, { expose }) {
    expose({ fetchList: mocks.fetchList })
    return () => h('div', { class: 'pro-page-stub' })
  },
})

interface ListSchema {
  title: string
  columns: Array<{ prop: string }>
  search: Array<{ prop: string }>
  rowActions: Array<{ key: string; visibleWhen?: string }>
  statusMap: Array<{ value: number; label: string }>
  api: {
    page: (params: Record<string, unknown>) => Promise<{ list: unknown[]; total: number }>
    create: (payload: Record<string, unknown>) => Promise<unknown>
    update: (id: number, payload: Record<string, unknown>) => Promise<unknown>
    remove: (id: number) => Promise<unknown>
  }
  mapPageParams: (base: { pageNum: number; pageSize: number }) => Record<string, number>
}

/** 挂载列表页并返回 schema 与 wrapper */
function mountList(component: typeof FormListPage | typeof PageListPage) {
  const wrapper = mount(component, {
    global: { stubs: { ProPage: ProPageStub } },
  })
  const proPage = wrapper.findComponent(ProPageStub)
  return { wrapper, proPage, schema: proPage.props('schema') as ListSchema }
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.fetchList.mockResolvedValue(undefined)
  mocks.listFormSchemas.mockResolvedValue({ list: [], total: 0 })
  mocks.listPageSchemas.mockResolvedValue({ list: [], total: 0 })
})

describe('表单管理列表页', () => {
  it('schema 定义列、搜索、行操作与状态映射', () => {
    const { schema } = mountList(FormListPage)
    expect(schema.title).toBe('表单')
    expect(schema.columns.map((c) => c.prop)).toEqual([
      'code',
      'name',
      'version',
      'status',
      'description',
      'updateTime',
    ])
    expect(schema.search.map((s) => s.prop)).toEqual(['keyword', 'status'])
    expect(schema.rowActions.map((r) => r.key)).toEqual(['edit', 'designer', 'publish', 'unpublish', 'delete'])
    expect(schema.rowActions.find((r) => r.key === 'publish')?.visibleWhen).toBe('status-off')
    expect(schema.rowActions.find((r) => r.key === 'unpublish')?.visibleWhen).toBe('status-on')
    expect(schema.statusMap).toEqual([
      { value: 0, label: '草稿', type: 'info' },
      { value: 1, label: '已发布', type: 'success' },
    ])
  })

  it('api.page 映射分页参数并过滤空筛选值', async () => {
    const { schema } = mountList(FormListPage)
    await schema.api.page({ page: '2', size: '50', keyword: '', status: '' })
    expect(mocks.listFormSchemas).toHaveBeenCalledWith({ page: 2, size: 50, keyword: undefined, status: undefined })

    await schema.api.page({ page: 1, size: 20, keyword: '客户', status: '1' })
    expect(mocks.listFormSchemas).toHaveBeenLastCalledWith({ page: 1, size: 20, keyword: '客户', status: 1 })
    expect(schema.mapPageParams({ pageNum: 3, pageSize: 15 })).toEqual({ page: 3, size: 15 })
  })

  it('api.create/update/remove 透传低代码 API', async () => {
    const { schema } = mountList(FormListPage)
    const payload = { code: 'customer_form', name: '客户', description: '', schemaJson: '{}' }
    await schema.api.create(payload)
    await schema.api.update(9, payload)
    await schema.api.remove(9)
    expect(mocks.createFormSchema).toHaveBeenCalledWith(payload)
    expect(mocks.updateFormSchema).toHaveBeenCalledWith(9, payload)
    expect(mocks.deleteFormSchema).toHaveBeenCalledWith(9)
  })

  it('designer 行操作跳转设计器并携带 id', async () => {
    const { proPage } = mountList(FormListPage)
    proPage.vm.$emit('row-action', 'designer', { id: 12 })
    await flushPromises()
    expect(mocks.push).toHaveBeenCalledWith({ path: '/lowcode/form-designer', query: { id: '12' } })
  })

  it('publish/unpublish 调用接口、提示成功并刷新列表', async () => {
    const { proPage } = mountList(FormListPage)
    proPage.vm.$emit('row-action', 'publish', { id: 12 })
    await flushPromises()
    expect(mocks.publishFormSchema).toHaveBeenCalledWith(12)
    expect(mocks.success).toHaveBeenCalledWith('表单已发布')
    expect(mocks.fetchList).toHaveBeenCalled()

    proPage.vm.$emit('row-action', 'unpublish', { id: 12 })
    await flushPromises()
    expect(mocks.unpublishFormSchema).toHaveBeenCalledWith(12)
    expect(mocks.success).toHaveBeenCalledWith('表单已下线')
  })

  it('发布失败经 showError 上报且不抛未捕获异常', async () => {
    const failure = new Error('boom')
    mocks.publishFormSchema.mockRejectedValueOnce(failure)
    const { proPage } = mountList(FormListPage)
    proPage.vm.$emit('row-action', 'publish', { id: 12 })
    await flushPromises()
    expect(mocks.showError).toHaveBeenCalledWith(failure, '发布表单失败')
  })
})

describe('页面管理列表页', () => {
  it('schema 定义列、搜索、行操作与状态映射', () => {
    const { schema } = mountList(PageListPage)
    expect(schema.title).toBe('页面')
    expect(schema.columns.map((c) => c.prop)).toEqual(['code', 'name', 'routePath', 'perms', 'status', 'updateTime'])
    expect(schema.search.map((s) => s.prop)).toEqual(['keyword', 'status'])
    expect(schema.rowActions.map((r) => r.key)).toEqual(['edit', 'designer', 'publish', 'unpublish', 'delete'])
    expect(schema.statusMap).toEqual([
      { value: 0, label: '草稿', type: 'info' },
      { value: 1, label: '已发布', type: 'success' },
    ])
  })

  it('api.page 映射分页参数并过滤空筛选值', async () => {
    const { schema } = mountList(PageListPage)
    await schema.api.page({ page: '1', size: '20', keyword: undefined, status: '0' })
    expect(mocks.listPageSchemas).toHaveBeenCalledWith({ page: 1, size: 20, keyword: undefined, status: 0 })
  })

  it('designer 行操作跳转页面设计器并携带 id', async () => {
    const { proPage } = mountList(PageListPage)
    proPage.vm.$emit('row-action', 'designer', { id: 7 })
    await flushPromises()
    expect(mocks.push).toHaveBeenCalledWith({ path: '/lowcode/page-designer', query: { id: '7' } })
  })

  it('publish/unpublish 调用接口、提示成功并刷新列表', async () => {
    const { proPage } = mountList(PageListPage)
    proPage.vm.$emit('row-action', 'publish', { id: 7 })
    await flushPromises()
    expect(mocks.publishPageSchema).toHaveBeenCalledWith(7)
    expect(mocks.success).toHaveBeenCalledWith('页面已发布')
    expect(mocks.fetchList).toHaveBeenCalled()

    proPage.vm.$emit('row-action', 'unpublish', { id: 7 })
    await flushPromises()
    expect(mocks.unpublishPageSchema).toHaveBeenCalledWith(7)
    expect(mocks.success).toHaveBeenCalledWith('页面已下线')
  })
})
