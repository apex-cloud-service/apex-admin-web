/**
 * 低代码导入导出页面测试
 * ------------------------------------------------------------------
 * 覆盖：
 * - 导出：加载表单/页面清单、选择编码调用导出接口并展示 JSON 预览
 * - 导出：清单加载失败经 showError 上报并回退手工编码输入
 * - 导出：未选择编码/手工编码非法时提示警告，导出失败经 showError 上报
 * - 导入：合法 JSON 按 NEW / OVERWRITE_DRAFT 模式调用接口并展示计数、冲突与告警
 * - 导入：非法 JSON、非对象、缺少 forms/pages 字段提示警告且不调用导入接口
 * - 导入：选择 JSON 文件后回填文本
 * - 模板：加载模板列表、空状态、刷新与 schemaJson 预览
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, inject, provide } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  listFormSchemas: vi.fn(),
  listPageSchemas: vi.fn(),
  exportLowcodeSchemas: vi.fn(),
  importLowcodeSchemas: vi.fn(),
  listLowcodeTemplates: vi.fn(),
  showError: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
}))

vi.mock('@/api/lowcode', () => ({
  listFormSchemas: mocks.listFormSchemas,
  listPageSchemas: mocks.listPageSchemas,
  exportLowcodeSchemas: mocks.exportLowcodeSchemas,
  importLowcodeSchemas: mocks.importLowcodeSchemas,
  listLowcodeTemplates: mocks.listLowcodeTemplates,
}))
vi.mock('@/utils/request', () => ({ showError: mocks.showError }))
vi.mock('element-plus', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: mocks.error },
}))

import PackagePage from '../package/index.vue'

/** 输入桩：按 type 渲染 input/textarea，支持 v-model、input 事件与 data-testid 透传 */
const ElInputStub = defineComponent({
  name: 'ElInput',
  props: { modelValue: { type: String, default: '' }, type: { type: String, default: 'text' } },
  emits: ['update:modelValue', 'input'],
  setup(props, { emit }) {
    const onInput = (event: Event) => {
      const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value
      emit('update:modelValue', value)
      emit('input', value)
    }
    return () =>
      props.type === 'textarea'
        ? h('textarea', { value: props.modelValue, onInput })
        : h('input', { value: props.modelValue, onInput })
  },
})

/** 下拉桩：支持 v-model 与 data-testid 透传 */
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: { modelValue: { type: [String, Number, Array], default: '' } },
  emits: ['update:modelValue'],
  setup(_, { slots }) {
    return () => h('div', { class: 'el-select-stub' }, slots.default?.())
  },
})

/** 表格桩：向列注入行数据，列渲染默认插槽（含行操作按钮） */
const ElTableStub = defineComponent({
  name: 'ElTable',
  props: { data: { type: Array, default: () => [] } },
  setup(props, { slots }) {
    provide(
      'tableRows',
      computed(() => props.data as Array<Record<string, unknown>>),
    )
    return () => h('div', { class: 'table-stub' }, slots.default?.())
  },
})

/** 表格列桩：按注入的行数据渲染默认插槽 */
const ElTableColumnStub = defineComponent({
  name: 'ElTableColumn',
  props: ['prop', 'label'],
  setup(props, { slots }) {
    const rows = inject(
      'tableRows',
      computed(() => [] as Array<Record<string, unknown>>),
    )
    return () =>
      h(
        'div',
        { class: 'table-column-stub', 'data-prop': props.prop },
        slots.default
          ? rows.value.map((row) => slots.default!({ row }))
          : rows.value.map((row) => String(row[props.prop] ?? '')).join(','),
      )
  },
})

const STUBS = {
  'el-card': { template: '<div><slot name="header" /><slot /></div>' },
  'el-tabs': { props: ['modelValue'], template: '<div class="tabs-stub"><slot /></div>' },
  'el-tab-pane': { props: ['label', 'name'], template: '<div class="tab-pane-stub"><slot /></div>' },
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { props: ['label'], template: '<div><span>{{ label }}</span><slot /></div>' },
  'el-button': { template: '<button><slot /></button>' },
  'el-input': ElInputStub,
  'el-select': ElSelectStub,
  'el-option': { props: ['label', 'value'], template: '<span>{{ label }}</span>' },
  'el-alert': {
    props: ['title'],
    template: '<div class="alert-stub"><span>{{ title }}</span><slot /></div>',
  },
  'el-descriptions': { template: '<div class="descriptions-stub"><slot /></div>' },
  'el-descriptions-item': {
    props: ['label'],
    template: '<div class="description-item-stub"><span>{{ label }}</span><slot /></div>',
  },
  'el-table': ElTableStub,
  'el-table-column': ElTableColumnStub,
  'el-empty': { props: ['description'], template: '<div class="empty-stub">{{ description }}</div>' },
  'el-dialog': {
    props: ['modelValue', 'title'],
    template: '<div v-if="modelValue" class="dialog-stub"><div>{{ title }}</div><slot /></div>',
  },
}

/** 挂载低代码导入导出页面 */
function mountPage() {
  return mount(PackagePage, {
    global: {
      stubs: STUBS,
      // v-loading 由 unplugin-vue-components 在应用构建时解析，单测环境用空指令占位
      directives: { loading: () => {} },
    },
  })
}

/**
 * 按 data-testid 查找下拉桩。
 * @param wrapper 页面包装器
 * @param testId data-testid 值
 * @returns 匹配的下拉桩
 */
function findSelect(wrapper: ReturnType<typeof mount>, testId: string) {
  return wrapper.findAllComponents(ElSelectStub).find((item) => item.attributes('data-testid') === testId)
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.listFormSchemas.mockResolvedValue({
    list: [{ id: 1, code: 'customer_form', name: '客户表单', schemaJson: '{}', status: 0 }],
    total: 1,
  })
  mocks.listPageSchemas.mockResolvedValue({
    list: [{ id: 2, code: 'customer_page', name: '客户页面', schemaJson: '{}', status: 0 }],
    total: 1,
  })
  mocks.listLowcodeTemplates.mockResolvedValue([
    {
      key: 'customer-form',
      name: '客户信息表单',
      type: 'FORM',
      description: '基础客户信息录入表单模板',
      schemaJson: '{"title":"客户信息","form":[]}',
    },
    {
      key: 'customer-page',
      name: '客户管理页面',
      type: 'PAGE',
      description: '基础客户列表页面模板（不含数据源，需按需配置）',
      schemaJson: '{"title":"客户管理","columns":[]}',
    },
  ])
})

describe('低代码导入导出页面：导出', () => {
  it('加载表单/页面清单、选择编码调用导出接口并展示 JSON 预览', async () => {
    mocks.exportLowcodeSchemas.mockResolvedValue({
      exportVersion: '1',
      exportedAt: '2026-12-25T10:00:00',
      forms: [{ code: 'customer_form', name: '客户表单' }],
      pages: [{ code: 'customer_page', name: '客户页面' }],
    })
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('低代码导入导出')
    expect(mocks.listFormSchemas).toHaveBeenCalledWith({ page: 1, size: 200 })
    expect(mocks.listPageSchemas).toHaveBeenCalledWith({ page: 1, size: 200 })
    expect(wrapper.text()).toContain('客户表单（customer_form）')
    expect(wrapper.text()).toContain('客户页面（customer_page）')

    findSelect(wrapper, 'export-form-select')!.vm.$emit('update:modelValue', ['customer_form'])
    findSelect(wrapper, 'export-page-select')!.vm.$emit('update:modelValue', ['customer_page'])
    await flushPromises()
    await wrapper.find('[data-testid="export-submit"]').trigger('click')
    await flushPromises()

    expect(mocks.exportLowcodeSchemas).toHaveBeenCalledWith(['form:customer_form', 'page:customer_page'])
    const preview = wrapper.find('[data-testid="export-json-preview"]')
    expect(preview.exists()).toBe(true)
    expect(preview.text()).toContain('"exportVersion": "1"')
    expect(preview.text()).toContain('customer_form')
    expect(wrapper.find('[data-testid="export-result"]').text()).toContain('表单 1 个，页面 1 个')
    expect(mocks.success).toHaveBeenCalledWith('导出成功')
  })

  it('清单加载失败经 showError 上报并回退手工编码输入', async () => {
    const failure = new Error('list failed')
    mocks.listFormSchemas.mockRejectedValueOnce(failure)
    mocks.listPageSchemas.mockRejectedValueOnce(failure)
    mocks.exportLowcodeSchemas.mockResolvedValue({ exportVersion: '1', forms: [], pages: [] })
    const wrapper = mountPage()
    await flushPromises()

    expect(mocks.showError).toHaveBeenCalledWith(failure, '加载表单清单失败')
    expect(mocks.showError).toHaveBeenCalledWith(failure, '加载页面清单失败')
    expect(wrapper.find('[data-testid="export-list-failed"]').exists()).toBe(true)

    await wrapper.find('[data-testid="export-manual-codes"]').setValue('form:manual_form, page:manual_page')
    await wrapper.find('[data-testid="export-submit"]').trigger('click')
    await flushPromises()

    expect(mocks.exportLowcodeSchemas).toHaveBeenCalledWith(['form:manual_form', 'page:manual_page'])
  })

  it('未选择编码或手工编码非法时提示警告且不调用导出接口', async () => {
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('[data-testid="export-submit"]').trigger('click')
    await flushPromises()
    expect(mocks.warning).toHaveBeenCalledWith('请选择或输入导出编码')

    await wrapper.find('[data-testid="export-manual-codes"]').setValue('bad_code')
    await wrapper.find('[data-testid="export-submit"]').trigger('click')
    await flushPromises()
    expect(mocks.warning).toHaveBeenCalledWith('导出编码需以 form: 或 page: 开头：bad_code')
    expect(mocks.exportLowcodeSchemas).not.toHaveBeenCalled()
  })

  it('导出失败经 showError 上报且不展示预览', async () => {
    const failure = new Error('export failed')
    mocks.exportLowcodeSchemas.mockRejectedValueOnce(failure)
    const wrapper = mountPage()
    await flushPromises()

    findSelect(wrapper, 'export-form-select')!.vm.$emit('update:modelValue', ['customer_form'])
    await flushPromises()
    await wrapper.find('[data-testid="export-submit"]').trigger('click')
    await flushPromises()

    expect(mocks.showError).toHaveBeenCalledWith(failure, '导出低代码包失败')
    expect(wrapper.find('[data-testid="export-json-preview"]').exists()).toBe(false)
  })
})

describe('低代码导入导出页面：导入', () => {
  it('合法 JSON 按 NEW 模式调用导入接口并展示计数、冲突与告警', async () => {
    const pkg = { exportVersion: '1', forms: [{ code: 'customer_form' }], pages: [{ code: 'customer_page' }] }
    mocks.importLowcodeSchemas.mockResolvedValue({
      formsCreated: 1,
      formsUpdated: 0,
      pagesCreated: 0,
      pagesUpdated: 1,
      conflicts: ['页面编码已存在，已跳过: dup_page'],
      warnings: ['跳过缺少编码的表单'],
    })
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="import-draft-note"]').text()).toContain('导入仅创建或覆盖草稿')
    await wrapper.find('[data-testid="import-json-textarea"]').setValue(JSON.stringify(pkg))
    await wrapper.find('[data-testid="import-submit"]').trigger('click')
    await flushPromises()

    expect(mocks.importLowcodeSchemas).toHaveBeenCalledWith({ mode: 'NEW', package: pkg })
    expect(wrapper.find('[data-testid="import-result"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="import-result-formsCreated"]').text()).toBe('1')
    expect(wrapper.find('[data-testid="import-result-formsUpdated"]').text()).toBe('0')
    expect(wrapper.find('[data-testid="import-result-pagesCreated"]').text()).toBe('0')
    expect(wrapper.find('[data-testid="import-result-pagesUpdated"]').text()).toBe('1')
    expect(wrapper.find('[data-testid="import-conflicts"]').text()).toContain('页面编码已存在，已跳过: dup_page')
    expect(wrapper.find('[data-testid="import-warnings"]').text()).toContain('跳过缺少编码的表单')
    expect(mocks.success).toHaveBeenCalledWith('导入完成')
  })

  it('切换为覆盖草稿模式后按 OVERWRITE_DRAFT 提交', async () => {
    const pkg = { forms: [{ code: 'customer_form' }], pages: [] }
    mocks.importLowcodeSchemas.mockResolvedValue({
      formsCreated: 0,
      formsUpdated: 1,
      pagesCreated: 0,
      pagesUpdated: 0,
      conflicts: [],
      warnings: [],
    })
    const wrapper = mountPage()
    await flushPromises()

    findSelect(wrapper, 'import-mode-select')!.vm.$emit('update:modelValue', 'OVERWRITE_DRAFT')
    await flushPromises()
    await wrapper.find('[data-testid="import-json-textarea"]').setValue(JSON.stringify(pkg))
    await wrapper.find('[data-testid="import-submit"]').trigger('click')
    await flushPromises()

    expect(mocks.importLowcodeSchemas).toHaveBeenCalledWith({ mode: 'OVERWRITE_DRAFT', package: pkg })
    expect(wrapper.find('[data-testid="import-result"]').text()).toContain('无冲突与告警')
  })

  it('非法 JSON 提示警告、展示错误且不调用导入接口，编辑后清除错误', async () => {
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('[data-testid="import-json-textarea"]').setValue('{invalid-json')
    await wrapper.find('[data-testid="import-submit"]').trigger('click')
    await flushPromises()

    expect(mocks.importLowcodeSchemas).not.toHaveBeenCalled()
    expect(mocks.warning).toHaveBeenCalledWith('导入 JSON 格式非法，请检查后重试')
    expect(wrapper.find('[data-testid="import-error"]').text()).toContain('导入 JSON 格式非法，请检查后重试')

    await wrapper.find('[data-testid="import-json-textarea"]').setValue('{"forms":[]}')
    await flushPromises()
    expect(wrapper.find('[data-testid="import-error"]').exists()).toBe(false)
  })

  it('JSON 非对象或缺少 forms/pages 字段时校验失败且不调用导入接口', async () => {
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('[data-testid="import-json-textarea"]').setValue('[]')
    await wrapper.find('[data-testid="import-submit"]').trigger('click')
    await flushPromises()
    expect(mocks.warning).toHaveBeenCalledWith('导入包必须是 JSON 对象')

    await wrapper.find('[data-testid="import-json-textarea"]').setValue('{"exportVersion":"1"}')
    await wrapper.find('[data-testid="import-submit"]').trigger('click')
    await flushPromises()
    expect(mocks.warning).toHaveBeenCalledWith('导入包缺少 forms 或 pages 字段')
    expect(mocks.importLowcodeSchemas).not.toHaveBeenCalled()
  })

  it('选择 JSON 文件后回填导入文本', async () => {
    const wrapper = mountPage()
    await flushPromises()
    const input = wrapper.find('[data-testid="import-file-input"]')
    const content = '{"forms":[],"pages":[]}'
    const file = new File([content], 'package.json', { type: 'application/json' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await flushPromises()

    const textarea = wrapper.find('[data-testid="import-json-textarea"]')
    expect((textarea.element as HTMLTextAreaElement).value).toBe(content)
  })

  it('导入失败经 showError 上报且不展示结果', async () => {
    const failure = new Error('import failed')
    mocks.importLowcodeSchemas.mockRejectedValueOnce(failure)
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('[data-testid="import-json-textarea"]').setValue('{"forms":[],"pages":[]}')
    await wrapper.find('[data-testid="import-submit"]').trigger('click')
    await flushPromises()

    expect(mocks.showError).toHaveBeenCalledWith(failure, '导入低代码包失败')
    expect(wrapper.find('[data-testid="import-result"]').exists()).toBe(false)
  })
})

describe('低代码导入导出页面：模板', () => {
  it('加载模板列表并支持预览 schemaJson', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(mocks.listLowcodeTemplates).toHaveBeenCalledTimes(1)
    expect(wrapper.find('[data-testid="template-table"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('customer-form')
    expect(wrapper.text()).toContain('客户信息表单')
    expect(wrapper.text()).toContain('FORM')
    expect(wrapper.text()).toContain('基础客户信息录入表单模板')

    await wrapper.find('[data-testid="template-preview-customer-form"]').trigger('click')
    await flushPromises()
    const dialog = wrapper.find('.dialog-stub')
    expect(dialog.exists()).toBe(true)
    expect(dialog.text()).toContain('模板预览 - 客户信息表单')
    expect(wrapper.find('[data-testid="template-preview-json"]').text()).toContain('"title": "客户信息"')
  })

  it('空列表展示空状态，刷新后重新加载模板', async () => {
    mocks.listLowcodeTemplates.mockResolvedValueOnce([])
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="template-empty"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="template-empty"]').text()).toContain('暂无低代码模板')

    await wrapper.find('[data-testid="template-refresh"]').trigger('click')
    await flushPromises()
    expect(mocks.listLowcodeTemplates).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[data-testid="template-empty"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="template-table"]').exists()).toBe(true)
  })

  it('模板加载失败经 showError 上报并展示空状态', async () => {
    const failure = new Error('templates failed')
    mocks.listLowcodeTemplates.mockRejectedValueOnce(failure)
    const wrapper = mountPage()
    await flushPromises()

    expect(mocks.showError).toHaveBeenCalledWith(failure, '加载低代码模板失败')
    expect(wrapper.find('[data-testid="template-empty"]').exists()).toBe(true)
  })
})
