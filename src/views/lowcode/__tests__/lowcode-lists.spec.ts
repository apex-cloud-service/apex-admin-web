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
  cloneFormSchema: vi.fn(),
  listPageSchemas: vi.fn(),
  createPageSchema: vi.fn(),
  updatePageSchema: vi.fn(),
  deletePageSchema: vi.fn(),
  publishPageSchema: vi.fn(),
  unpublishPageSchema: vi.fn(),
  clonePageSchema: vi.fn(),
  listLowcodeTemplates: vi.fn(),
  listFormReleases: vi.fn(),
  listPageReleases: vi.fn(),
  getFormRelease: vi.fn(),
  getPageRelease: vi.fn(),
  diffFormReleases: vi.fn(),
  diffPageReleases: vi.fn(),
  rollbackFormSchema: vi.fn(),
  rollbackPageSchema: vi.fn(),
  showError: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  confirm: vi.fn().mockResolvedValue('confirm'),
}))

vi.mock('@/api/lowcode', () => ({
  listFormSchemas: mocks.listFormSchemas,
  createFormSchema: mocks.createFormSchema,
  updateFormSchema: mocks.updateFormSchema,
  deleteFormSchema: mocks.deleteFormSchema,
  publishFormSchema: mocks.publishFormSchema,
  unpublishFormSchema: mocks.unpublishFormSchema,
  cloneFormSchema: mocks.cloneFormSchema,
  listPageSchemas: mocks.listPageSchemas,
  createPageSchema: mocks.createPageSchema,
  updatePageSchema: mocks.updatePageSchema,
  deletePageSchema: mocks.deletePageSchema,
  publishPageSchema: mocks.publishPageSchema,
  unpublishPageSchema: mocks.unpublishPageSchema,
  clonePageSchema: mocks.clonePageSchema,
  listLowcodeTemplates: mocks.listLowcodeTemplates,
  listFormReleases: mocks.listFormReleases,
  listPageReleases: mocks.listPageReleases,
  getFormRelease: mocks.getFormRelease,
  getPageRelease: mocks.getPageRelease,
  diffFormReleases: mocks.diffFormReleases,
  diffPageReleases: mocks.diffPageReleases,
  rollbackFormSchema: mocks.rollbackFormSchema,
  rollbackPageSchema: mocks.rollbackPageSchema,
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: mocks.push }) }))
vi.mock('@/utils/request', () => ({ showError: mocks.showError }))
vi.mock('element-plus', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: mocks.error },
  ElMessageBox: { confirm: mocks.confirm },
}))

import FormListPage from '../form/index.vue'
import PageListPage from '../page/index.vue'

/** ProPage 桩：暴露 fetchList 并转发 schema */
const ProPageStub = defineComponent({
  name: 'ProPage',
  props: {
    schema: { type: Object, required: true },
  },
  emits: ['row-action', 'toolbar'],
  setup(_, { expose }) {
    expose({ fetchList: mocks.fetchList })
    return () => h('div', { class: 'pro-page-stub' })
  },
})

/** 弹窗/表单类 Element Plus 桩（模板创建弹窗使用） */
const LIST_STUBS = {
  ProPage: ProPageStub,
  'el-dialog': {
    props: ['modelValue', 'title'],
    template: '<div v-if="modelValue" class="dialog-stub"><slot /><slot name="footer" /></div>',
  },
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { props: ['label'], template: '<div><span>{{ label }}</span><slot /></div>' },
  'el-select': { template: '<div><slot /></div>' },
  'el-option': { props: ['label', 'value'], template: '<span>{{ label }}</span>' },
  'el-button': { template: '<button><slot /></button>' },
  'el-empty': { template: '<div class="empty-stub" />' },
}

/** 按文本查找按钮 */
function findButton(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((item) => item.text().trim() === text)
}

/** 版本历史抽屉桩：仅暴露 props 供断言 */
const ReleaseHistoryDrawerStub = defineComponent({
  name: 'ReleaseHistoryDrawer',
  props: {
    modelValue: { type: Boolean, default: false },
    type: { type: String, default: 'form' },
    schemaId: { type: Number, default: 0 },
    schemaName: { type: String, default: '' },
  },
  emits: ['update:modelValue', 'rolled-back'],
  setup() {
    return () => h('div', { class: 'release-history-stub' })
  },
})

interface ListSchema {
  title: string
  columns: Array<{ prop: string }>
  search: Array<{ prop: string }>
  toolbar?: Array<{ key: string }>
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
    global: { stubs: { ...LIST_STUBS, ReleaseHistoryDrawer: ReleaseHistoryDrawerStub } },
  })
  const proPage = wrapper.findComponent(ProPageStub)
  return { wrapper, proPage, schema: proPage.props('schema') as ListSchema }
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.fetchList.mockResolvedValue(undefined)
  mocks.listFormSchemas.mockResolvedValue({ list: [], total: 0 })
  mocks.listPageSchemas.mockResolvedValue({ list: [], total: 0 })
  mocks.listLowcodeTemplates.mockResolvedValue([])
})

describe('表单管理列表页', () => {
  it('schema 定义列、搜索、行操作与状态映射', () => {
    const { schema } = mountList(FormListPage)
    expect(schema.title).toBe('表单')
    expect(schema.columns.map((c) => c.prop)).toEqual([
      'code',
      'name',
      'version',
      'releaseVersion',
      'status',
      'description',
      'updateTime',
    ])
    expect(schema.search.map((s) => s.prop)).toEqual(['keyword', 'status'])
    expect(schema.rowActions.map((r) => r.key)).toEqual([
      'edit',
      'designer',
      'publish',
      'unpublish',
      'clone',
      'history',
      'delete',
    ])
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

  it('clone 行操作调用克隆接口、提示并刷新列表', async () => {
    const { proPage } = mountList(FormListPage)
    proPage.vm.$emit('row-action', 'clone', { id: 12 })
    await flushPromises()
    expect(mocks.cloneFormSchema).toHaveBeenCalledWith(12)
    expect(mocks.success).toHaveBeenCalledWith('表单已克隆为草稿')
    expect(mocks.fetchList).toHaveBeenCalled()
  })

  it('history 行操作打开版本历史抽屉并传递当前表单', async () => {
    const { wrapper, proPage } = mountList(FormListPage)
    proPage.vm.$emit('row-action', 'history', { id: 12, name: '客户表单' })
    await flushPromises()
    const drawer = wrapper.findComponent({ name: 'ReleaseHistoryDrawer' })
    expect(drawer.exists()).toBe(true)
    expect(drawer.props('modelValue')).toBe(true)
    expect(drawer.props('schemaId')).toBe(12)
    expect(drawer.props('schemaName')).toBe('客户表单')
    expect(drawer.props('type')).toBe('form')
  })

  it('从模板创建：仅展示 FORM 模板并直接创建表单草稿后刷新列表', async () => {
    mocks.listLowcodeTemplates.mockResolvedValue([
      {
        key: 'Basic_Form',
        name: '基础表单',
        type: 'FORM',
        description: '通用表单',
        schemaJson: '{"title":"模板表单","form":[]}',
      },
      { key: 'basic_page', name: '基础页面', type: 'PAGE', schemaJson: '{"title":"模板页面","columns":[],"form":[]}' },
    ])
    mocks.createFormSchema.mockResolvedValue({ id: 99 })
    const { wrapper, proPage, schema } = mountList(FormListPage)
    expect(schema.toolbar?.map((item) => item.key)).toContain('from-template')
    proPage.vm.$emit('toolbar', 'from-template')
    await flushPromises()
    expect(mocks.listLowcodeTemplates).toHaveBeenCalled()
    const dialog = wrapper.find('.dialog-stub')
    expect(dialog.exists()).toBe(true)
    expect(dialog.text()).not.toContain('基础页面')
    await findButton(wrapper, '创建草稿')!.trigger('click')
    await flushPromises()
    expect(mocks.createFormSchema).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '基础表单',
        description: '通用表单',
        schemaJson: '{"title":"模板表单","form":[]}',
      }),
    )
    const payload = mocks.createFormSchema.mock.calls[0][0] as { code: string }
    expect(payload.code).toMatch(/^basic_form_\d+$/)
    expect(mocks.success).toHaveBeenCalledWith('已从模板创建表单草稿')
    expect(mocks.fetchList).toHaveBeenCalled()
  })
})

describe('页面管理列表页', () => {
  it('schema 定义列、搜索、行操作与状态映射', () => {
    const { schema } = mountList(PageListPage)
    expect(schema.title).toBe('页面')
    expect(schema.columns.map((c) => c.prop)).toEqual([
      'code',
      'name',
      'routePath',
      'perms',
      'version',
      'releaseVersion',
      'menuId',
      'status',
      'updateTime',
    ])
    expect(schema.search.map((s) => s.prop)).toEqual(['keyword', 'status'])
    expect(schema.rowActions.map((r) => r.key)).toEqual([
      'edit',
      'designer',
      'publish',
      'unpublish',
      'clone',
      'history',
      'delete',
    ])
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

  it('clone 行操作调用页面克隆接口并刷新列表', async () => {
    const { proPage } = mountList(PageListPage)
    proPage.vm.$emit('row-action', 'clone', { id: 7 })
    await flushPromises()
    expect(mocks.clonePageSchema).toHaveBeenCalledWith(7)
    expect(mocks.success).toHaveBeenCalledWith('页面已克隆为草稿')
    expect(mocks.fetchList).toHaveBeenCalled()
  })

  it('从模板创建：仅展示 PAGE 模板并生成默认 routePath 与编码', async () => {
    mocks.listLowcodeTemplates.mockResolvedValue([
      { key: 'basic_form', name: '基础表单', type: 'FORM', schemaJson: '{"title":"模板表单","form":[]}' },
      {
        key: 'List_Page',
        name: '列表页面',
        type: 'PAGE',
        description: '通用列表页',
        schemaJson: '{"title":"模板页面","columns":[],"form":[]}',
      },
    ])
    mocks.createPageSchema.mockResolvedValue({ id: 100 })
    const { wrapper, proPage, schema } = mountList(PageListPage)
    expect(schema.toolbar?.map((item) => item.key)).toContain('from-template')
    proPage.vm.$emit('toolbar', 'from-template')
    await flushPromises()
    const dialog = wrapper.find('.dialog-stub')
    expect(dialog.text()).not.toContain('基础表单')
    await findButton(wrapper, '创建草稿')!.trigger('click')
    await flushPromises()
    const payload = mocks.createPageSchema.mock.calls[0][0] as {
      code: string
      name: string
      routePath: string
      icon: string
      perms: string
      schemaJson: string
    }
    expect(payload.code).toMatch(/^list_page_\d+$/)
    expect(payload.name).toBe('列表页面')
    expect(payload.routePath).toBe(`/lowcode/render/${payload.code}`)
    expect(payload.icon).toBe('')
    expect(payload.perms).toBe('')
    expect(payload.schemaJson).toBe('{"title":"模板页面","columns":[],"form":[]}')
    expect(mocks.success).toHaveBeenCalledWith('已从模板创建页面草稿')
    expect(mocks.fetchList).toHaveBeenCalled()
  })
})
