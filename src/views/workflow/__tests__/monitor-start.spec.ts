/**
 * 工作流监控页「发起流程」表单集成测试
 * ------------------------------------------------------------------
 * 覆盖：
 * - 输入 workflowCode 后查询流程定义（listWorkflowDefinitions），按 formCode 渲染 FormRuntime
 * - 定义绑定表单时提交校验并携带 formData JSON 字符串，contextJson 行为保持
 * - 定义未绑定表单时不渲染表单，payload 不含 formData
 * - 查询定义失败时给出错误提示且不阻断原有发起流程
 * - 表单校验失败时阻断发起
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  listWorkflowDefinitions: vi.fn(),
  startWorkflowInstance: vi.fn(),
  getFormSchemaByCode: vi.fn(),
  showError: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  formValidate: vi.fn(),
}))

vi.mock('@/api/workflow', () => ({
  listWorkflowDefinitions: mocks.listWorkflowDefinitions,
  startWorkflowInstance: mocks.startWorkflowInstance,
}))
vi.mock('@/api/lowcode', () => ({ getFormSchemaByCode: mocks.getFormSchemaByCode }))
vi.mock('@/utils/request', () => ({ showError: mocks.showError }))
vi.mock('element-plus/es/components/message/index.mjs', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: mocks.error },
}))
vi.mock('@element-plus/icons-vue', () => ({ Plus: {} }))
vi.mock('../monitor/Statistics.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../monitor/InstanceList.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../monitor/PendingTasks.vue', () => ({ default: { template: '<div />' } }))

import MonitorPage from '../monitor/index.vue'

/** el-form 桩：流程表单（含 workflowCode）直接通过；FormRuntime 表单委托 mock */
const ElFormStub = defineComponent({
  name: 'ElForm',
  props: ['model', 'rules'],
  setup(props, { expose, slots }) {
    expose({
      validate: () => {
        const model = props.model as Record<string, unknown> | undefined
        if (model && 'workflowCode' in model) return Promise.resolve(true)
        return mocks.formValidate()
      },
    })
    return () => h('form', {}, slots.default?.())
  },
})

/** el-form-item 桩：输出 label 与 data-prop */
const ElFormItemStub = defineComponent({
  name: 'ElFormItem',
  props: ['label', 'prop'],
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'form-item', 'data-prop': props.prop }, [
        h('span', { class: 'form-label' }, props.label),
        slots.default?.(),
      ])
  },
})

/** el-input 桩：支持 input/textarea、v-model 与 blur 透传 */
const ElInputStub = defineComponent({
  name: 'ElInput',
  props: {
    modelValue: { type: [String, Number], default: '' },
    type: { type: String, default: 'text' },
    disabled: { type: Boolean, default: false },
    placeholder: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit, attrs }) {
    const onInput = (event: Event) => {
      const target = event.target as HTMLInputElement | HTMLTextAreaElement
      emit('update:modelValue', target.value)
    }
    return () =>
      props.type === 'textarea'
        ? h('textarea', {
            ...attrs,
            value: props.modelValue ?? '',
            disabled: props.disabled,
            placeholder: props.placeholder,
            onInput,
          })
        : h('input', {
            ...attrs,
            value: props.modelValue ?? '',
            disabled: props.disabled,
            placeholder: props.placeholder,
            onInput,
          })
  },
})

/** el-button 桩：透传 click */
const ElButtonStub = defineComponent({
  name: 'ElButton',
  props: ['type', 'loading', 'icon', 'disabled'],
  emits: ['click'],
  setup(_, { emit, slots }) {
    return () => h('button', { onClick: (event: MouseEvent) => emit('click', event) }, slots.default?.())
  },
})

const STUBS = {
  'el-tabs': { template: '<div><slot /></div>' },
  'el-tab-pane': { template: '<div><slot /></div>' },
  'el-button': ElButtonStub,
  'el-form': ElFormStub,
  'el-form-item': ElFormItemStub,
  'el-input': ElInputStub,
  'el-dialog': {
    props: ['modelValue', 'title'],
    template: '<div v-if="modelValue" class="dialog-stub"><slot /><slot name="footer" /></div>',
  },
  'el-alert': {
    props: ['title', 'description'],
    template: '<div class="alert-stub">{{ title }}|{{ description }}</div>',
  },
  'el-input-number': true,
}

/** 合法表单 schema */
const LEAVE_SCHEMA = JSON.stringify({
  title: '请假申请',
  form: [
    { prop: 'name', label: '姓名', control: 'input' },
    { prop: 'days', label: '天数', control: 'number', defaultValue: 1 },
  ],
})

/** 已发布且绑定表单的流程定义 */
const DEFINITION = {
  id: 1,
  code: 'leave-approval',
  name: '请假审批',
  version: 1,
  enabled: true,
  status: 'PUBLISHED',
  formCode: 'leave_form',
}

/** 按文本查找按钮 */
function findButton(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((item) => item.text().trim() === text)
}

/** 打开发起流程对话框并输入流程编码 */
async function openStart(wrapper: ReturnType<typeof mount>, code = 'leave-approval') {
  await flushPromises()
  await findButton(wrapper, '发起流程')!.trigger('click')
  await flushPromises()
  await wrapper.find('[data-testid="start-workflow-code"]').setValue(code)
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.listWorkflowDefinitions.mockResolvedValue({ list: [DEFINITION], total: 1 })
  mocks.getFormSchemaByCode.mockResolvedValue({ schemaJson: LEAVE_SCHEMA })
  mocks.startWorkflowInstance.mockResolvedValue({ id: 100 })
  mocks.formValidate.mockResolvedValue(true)
})

describe('发起流程：低代码表单集成', () => {
  it('查询流程定义后按 formCode 渲染表单，提交时携带 formData JSON 字符串', async () => {
    const wrapper = mount(MonitorPage, { global: { stubs: STUBS } })
    await openStart(wrapper)
    await wrapper.find('[data-testid="lookup-definition"]').trigger('click')
    await flushPromises()

    expect(mocks.listWorkflowDefinitions).toHaveBeenCalledWith({
      workflowCode: 'leave-approval',
      pageNum: 1,
      pageSize: 10,
    })
    expect(mocks.getFormSchemaByCode).toHaveBeenCalledWith('leave_form')
    const dialog = wrapper.find('.dialog-stub')
    expect(dialog.text()).toContain('姓名')

    await dialog.find('[data-prop="businessKey"] input').setValue('BK-001')
    await dialog.find('[data-prop="name"] input').setValue('张三')
    await dialog.find('[data-prop="contextJson"] textarea').setValue('{"days":3}')
    await findButton(wrapper, '发起')!.trigger('click')
    await flushPromises()

    expect(mocks.formValidate).toHaveBeenCalled()
    expect(mocks.startWorkflowInstance).toHaveBeenCalledTimes(1)
    const [code, payload] = mocks.startWorkflowInstance.mock.calls[0]
    expect(code).toBe('leave-approval')
    expect(payload.businessKey).toBe('BK-001')
    expect(payload.contextJson).toBe('{"days":3}')
    expect(JSON.parse(payload.formData)).toEqual({ name: '张三', days: 1 })
  })

  it('流程编码输入框失焦时也触发定义查询', async () => {
    const wrapper = mount(MonitorPage, { global: { stubs: STUBS } })
    await openStart(wrapper, 'leave-approval')
    await wrapper.find('[data-testid="start-workflow-code"]').trigger('blur')
    await flushPromises()
    expect(mocks.listWorkflowDefinitions).toHaveBeenCalledWith({
      workflowCode: 'leave-approval',
      pageNum: 1,
      pageSize: 10,
    })
    expect(mocks.getFormSchemaByCode).toHaveBeenCalledWith('leave_form')
  })

  it('定义未绑定表单时不渲染 FormRuntime，payload 不含 formData 且保留 contextJson', async () => {
    mocks.listWorkflowDefinitions.mockResolvedValue({
      list: [{ ...DEFINITION, formCode: undefined }],
      total: 1,
    })
    const wrapper = mount(MonitorPage, { global: { stubs: STUBS } })
    await openStart(wrapper)
    await wrapper.find('[data-testid="lookup-definition"]').trigger('click')
    await flushPromises()

    expect(mocks.getFormSchemaByCode).not.toHaveBeenCalled()
    const dialog = wrapper.find('.dialog-stub')
    expect(dialog.find('[data-prop="name"]').exists()).toBe(false)
    await dialog.find('[data-prop="businessKey"] input').setValue('BK-002')
    await dialog.find('[data-prop="contextJson"] textarea').setValue('{"days":2}')
    await findButton(wrapper, '发起')!.trigger('click')
    await flushPromises()

    const [code, payload] = mocks.startWorkflowInstance.mock.calls[0]
    expect(code).toBe('leave-approval')
    expect(payload.contextJson).toBe('{"days":2}')
    expect(payload).not.toHaveProperty('formData')
  })

  it('查询流程定义失败时提示错误，原有发起流程仍可提交', async () => {
    mocks.listWorkflowDefinitions.mockRejectedValue(new Error('查询失败'))
    const wrapper = mount(MonitorPage, { global: { stubs: STUBS } })
    await openStart(wrapper)
    await wrapper.find('[data-testid="lookup-definition"]').trigger('click')
    await flushPromises()

    expect(mocks.showError).toHaveBeenCalledWith(expect.any(Error), '查询流程定义失败')
    const dialog = wrapper.find('.dialog-stub')
    await dialog.find('[data-prop="businessKey"] input').setValue('BK-003')
    await findButton(wrapper, '发起')!.trigger('click')
    await flushPromises()
    const [, payload] = mocks.startWorkflowInstance.mock.calls[0]
    expect(payload.businessKey).toBe('BK-003')
    expect(payload).not.toHaveProperty('formData')
  })

  it('表单校验失败时阻断发起', async () => {
    mocks.formValidate.mockRejectedValue(new Error('校验失败'))
    const wrapper = mount(MonitorPage, { global: { stubs: STUBS } })
    await openStart(wrapper)
    await wrapper.find('[data-testid="lookup-definition"]').trigger('click')
    await flushPromises()

    await wrapper.find('.dialog-stub [data-prop="businessKey"] input').setValue('BK-004')
    await findButton(wrapper, '发起')!.trigger('click')
    await flushPromises()
    expect(mocks.startWorkflowInstance).not.toHaveBeenCalled()
    expect(mocks.warning).toHaveBeenCalledWith('请先完善表单后再提交')
  })
})
