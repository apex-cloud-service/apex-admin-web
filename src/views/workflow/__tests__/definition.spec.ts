/**
 * 工作流定义页面测试
 * ------------------------------------------------------------------
 * 覆盖关联低代码表单（formCode）：
 * - 加载已发布表单清单供下拉选择
 * - 新建/编辑提交携带 formCode，编辑回填 formCode
 * - 列表列与详情展示 formCode
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, inject, provide } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  listWorkflowDefinitions: vi.fn(),
  getWorkflowDefinition: vi.fn(),
  createWorkflowDefinition: vi.fn(),
  updateWorkflowDefinition: vi.fn(),
  publishWorkflowDefinition: vi.fn(),
  toggleWorkflowDefinition: vi.fn(),
  validateWorkflowDefinition: vi.fn(),
  listWorkflowDefinitionVersions: vi.fn(),
  listPublishedForms: vi.fn(),
  showError: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  confirm: vi.fn().mockResolvedValue('confirm'),
}))

vi.mock('@/api/workflow', () => ({
  listWorkflowDefinitions: mocks.listWorkflowDefinitions,
  getWorkflowDefinition: mocks.getWorkflowDefinition,
  createWorkflowDefinition: mocks.createWorkflowDefinition,
  updateWorkflowDefinition: mocks.updateWorkflowDefinition,
  publishWorkflowDefinition: mocks.publishWorkflowDefinition,
  toggleWorkflowDefinition: mocks.toggleWorkflowDefinition,
  validateWorkflowDefinition: mocks.validateWorkflowDefinition,
  listWorkflowDefinitionVersions: mocks.listWorkflowDefinitionVersions,
}))
vi.mock('@/api/lowcode', () => ({ listPublishedForms: mocks.listPublishedForms }))
vi.mock('@/utils/request', () => ({ showError: mocks.showError }))
vi.mock('element-plus/es/components/message-box/index.mjs', () => ({
  ElMessageBox: { confirm: mocks.confirm },
}))
vi.mock('element-plus/es/components/message/index.mjs', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: mocks.error },
}))
vi.mock('@element-plus/icons-vue', () => ({ Plus: {}, Refresh: {}, Search: {} }))

import WorkflowDefinitionPage from '../definition/index.vue'

/** 输入桩：按 type 渲染 input/textarea，支持 v-model 与 data-testid 透传 */
const ElInputStub = defineComponent({
  name: 'ElInput',
  props: { modelValue: { type: String, default: '' }, type: { type: String, default: 'text' } },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      props.type === 'textarea'
        ? h('textarea', {
            value: props.modelValue,
            onInput: (event: Event) => emit('update:modelValue', (event.target as HTMLTextAreaElement).value),
          })
        : h('input', {
            value: props.modelValue,
            onInput: (event: Event) => emit('update:modelValue', (event.target as HTMLInputElement).value),
          })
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

const ElFormStub = defineComponent({
  name: 'ElForm',
  setup(_, { expose, slots }) {
    expose({ validate: () => Promise.resolve(true) })
    return () => h('form', {}, slots.default?.())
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
  'el-button': { template: '<button><slot /></button>' },
  'el-input': ElInputStub,
  'el-select': ElSelectStub,
  'el-option': { props: ['label'], template: '<span />' },
  'el-form': ElFormStub,
  'el-form-item': { props: ['label'], template: '<div><span>{{ label }}</span><slot /></div>' },
  'el-table': ElTableStub,
  'el-table-column': ElTableColumnStub,
  'el-tag': { template: '<span><slot /></span>' },
  'el-dialog': {
    props: ['modelValue', 'title'],
    template: '<div v-if="modelValue" class="dialog-stub"><slot /><slot name="footer" /></div>',
  },
  'el-drawer': {
    props: ['modelValue', 'title'],
    template: '<div v-if="modelValue" class="drawer-stub"><slot /></div>',
  },
  'el-descriptions': { template: '<div><slot /></div>' },
  'el-descriptions-item': { props: ['label'], template: '<div><span>{{ label }}</span><slot /></div>' },
  'el-divider': { template: '<div><slot /></div>' },
  Pagination: { template: '<div />' },
}

const DEFINITION_INFO = {
  id: 1,
  code: 'leave-approval',
  name: '请假审批',
  description: '请假流程',
  version: 1,
  status: 'DRAFT',
  enabled: false,
  nodes: [],
  edges: [],
  formCode: 'customer_form',
}

/** 按文本查找按钮 */
function findButton(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((item) => item.text().trim() === text)
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.listWorkflowDefinitions.mockResolvedValue({ list: [DEFINITION_INFO], total: 1 })
  mocks.listPublishedForms.mockResolvedValue([
    { code: 'customer_form', name: '客户信息', version: 1, releaseVersion: 1 },
  ])
  mocks.getWorkflowDefinition.mockResolvedValue(DEFINITION_INFO)
  mocks.createWorkflowDefinition.mockResolvedValue({})
  mocks.updateWorkflowDefinition.mockResolvedValue({})
  mocks.confirm.mockResolvedValue('confirm')
})

describe('工作流定义页面：关联表单', () => {
  it('加载已发布表单并在列表列展示关联表单列', async () => {
    const wrapper = mount(WorkflowDefinitionPage, { global: { stubs: STUBS } })
    await flushPromises()
    expect(mocks.listPublishedForms).toHaveBeenCalled()
    const columns = wrapper.findAllComponents({ name: 'ElTableColumn' })
    expect(columns.some((item) => item.props('prop') === 'formCode')).toBe(true)
  })

  it('新建流程时选择已发布表单并提交 formCode', async () => {
    const wrapper = mount(WorkflowDefinitionPage, { global: { stubs: STUBS } })
    await flushPromises()
    await findButton(wrapper, '新建流程定义')!.trigger('click')
    await flushPromises()
    const dialog = wrapper.find('.dialog-stub')
    const inputs = dialog.findAll('input')
    const textareas = dialog.findAll('textarea')
    await inputs[0].setValue('leave-approval')
    await inputs[1].setValue('请假审批')
    await textareas[0].setValue('说明')
    await textareas[1].setValue('{"nodes":[],"edges":[]}')
    const formCodeSelect = dialog
      .findAllComponents(ElSelectStub)
      .find((item: VueWrapper) => item.attributes('data-testid') === 'workflow-form-code')
    expect(formCodeSelect).toBeTruthy()
    formCodeSelect!.vm.$emit('update:modelValue', 'customer_form')
    await flushPromises()
    await findButton(wrapper, '保存')!.trigger('click')
    await flushPromises()
    expect(mocks.createWorkflowDefinition).toHaveBeenCalledWith({
      workflowCode: 'leave-approval',
      workflowName: '请假审批',
      description: '说明',
      dagJson: '{"nodes":[],"edges":[]}',
      formCode: 'customer_form',
    })
  })

  it('编辑流程时回填并提交 formCode，详情展示关联表单', async () => {
    const wrapper = mount(WorkflowDefinitionPage, { global: { stubs: STUBS } })
    await flushPromises()
    await findButton(wrapper, '编辑')!.trigger('click')
    await flushPromises()
    const dialog = wrapper.find('.dialog-stub')
    const formCodeSelect = dialog
      .findAllComponents(ElSelectStub)
      .find((item: VueWrapper) => item.attributes('data-testid') === 'workflow-form-code')
    expect(formCodeSelect!.props('modelValue')).toBe('customer_form')
    await findButton(wrapper, '保存')!.trigger('click')
    await flushPromises()
    expect(mocks.updateWorkflowDefinition).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ workflowName: '请假审批', formCode: 'customer_form' }),
    )

    await findButton(wrapper, '详情')!.trigger('click')
    await flushPromises()
    expect(wrapper.find('.drawer-stub').text()).toContain('customer_form')
  })
})
