/**
 * FormRuntime 组件测试
 * ------------------------------------------------------------------
 * 覆盖：
 * - 按 formCode 加载已发布表单、解析 schema 并渲染字段
 * - 加载中 / 接口失败 / schema 解析失败状态
 * - modelValue 初始化、编辑同步 update:modelValue、外部值变化回填
 * - validate() 委托 el-form 校验，加载失败返回 false
 * - readonly 禁用控件、field-<prop> slot 与 customRender 未注册告警
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  getFormSchemaByCode: vi.fn(),
  formValidate: vi.fn(),
}))

vi.mock('@/api/lowcode', () => ({ getFormSchemaByCode: mocks.getFormSchemaByCode }))

import FormRuntime from '../FormRuntime.vue'

/** el-form 桩：暴露 validate 委托到 mock */
const ElFormStub = defineComponent({
  name: 'ElForm',
  props: ['model', 'rules'],
  setup(_, { expose, slots }) {
    expose({ validate: () => mocks.formValidate() })
    return () => h('form', {}, slots.default?.())
  },
})

/** el-form-item 桩：输出 label 与 data-prop，便于按字段定位 */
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

/** el-input 桩：支持 input/textarea 与 v-model */
const ElInputStub = defineComponent({
  name: 'ElInput',
  props: {
    modelValue: { type: [String, Number], default: '' },
    type: { type: String, default: 'text' },
    disabled: { type: Boolean, default: false },
    placeholder: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const onInput = (event: Event) => {
      const target = event.target as HTMLInputElement | HTMLTextAreaElement
      emit('update:modelValue', target.value)
    }
    return () =>
      props.type === 'textarea'
        ? h('textarea', {
            value: props.modelValue ?? '',
            disabled: props.disabled,
            placeholder: props.placeholder,
            onInput,
          })
        : h('input', {
            value: props.modelValue ?? '',
            disabled: props.disabled,
            placeholder: props.placeholder,
            onInput,
          })
  },
})

const STUBS = {
  'el-form': ElFormStub,
  'el-form-item': ElFormItemStub,
  'el-input': ElInputStub,
  'el-alert': {
    props: ['title', 'description'],
    template: '<div class="alert-stub">{{ title }}|{{ description }}</div>',
  },
  'el-input-number': true,
  'el-select': true,
  'el-option': true,
  'el-switch': true,
  'el-tree-select': true,
  'el-date-picker': true,
  FileUpload: true,
}

/** 合法表单 schema：包含必填输入与带默认值的数字字段 */
const SCHEMA_JSON = JSON.stringify({
  title: '请假申请',
  form: [
    { prop: 'name', label: '姓名', control: 'input', rules: [{ required: true, message: '请输入姓名' }] },
    { prop: 'days', label: '天数', control: 'number', defaultValue: 1 },
  ],
})

interface RuntimeProps {
  formCode: string
  modelValue?: Record<string, unknown> | null
  readonly?: boolean
}

/** 挂载 FormRuntime */
function mountRuntime(overrides: Partial<RuntimeProps> = {}) {
  return mount(FormRuntime, {
    props: { formCode: 'leave_form', ...overrides },
    global: { stubs: STUBS },
  })
}

/** 读取暴露的 validate 方法 */
function validateOf(wrapper: ReturnType<typeof mount>): () => Promise<boolean> {
  return (wrapper.vm as unknown as { validate: () => Promise<boolean> }).validate
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.formValidate.mockResolvedValue(true)
  mocks.getFormSchemaByCode.mockResolvedValue({
    id: 1,
    code: 'leave_form',
    name: '请假申请',
    schemaJson: SCHEMA_JSON,
    status: 1,
  })
})

describe('FormRuntime', () => {
  it('加载中展示 loading，随后按 formCode 加载解析并渲染字段', async () => {
    const wrapper = mountRuntime({ modelValue: { name: '张三' } })
    expect(wrapper.find('[data-testid="form-runtime-loading"]').exists()).toBe(true)
    await flushPromises()
    expect(mocks.getFormSchemaByCode).toHaveBeenCalledWith('leave_form')
    expect(wrapper.find('[data-testid="form-runtime-loading"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('姓名')
    expect(wrapper.text()).toContain('天数')
    expect((wrapper.find('[data-prop="name"] input').element as HTMLInputElement).value).toBe('张三')
  })

  it('modelValue 与字段默认值合并后通过 update:modelValue 同步', async () => {
    const wrapper = mountRuntime({ modelValue: { name: '张三' } })
    await flushPromises()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted!.at(-1)![0]).toEqual({ name: '张三', days: 1 })
  })

  it('编辑字段时通过 update:modelValue 同步最新值', async () => {
    const wrapper = mountRuntime({ modelValue: { name: '张三', days: 2 } })
    await flushPromises()
    await wrapper.find('[data-prop="name"] input').setValue('李四')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted!.at(-1)![0]).toMatchObject({ name: '李四', days: 2 })
  })

  it('外部 modelValue 变化时回填表单', async () => {
    const wrapper = mountRuntime({ modelValue: { name: '张三', days: 1 } })
    await flushPromises()
    await wrapper.setProps({ modelValue: { name: '王五', days: 5 } })
    await flushPromises()
    expect((wrapper.find('[data-prop="name"] input').element as HTMLInputElement).value).toBe('王五')
  })

  it('接口失败展示错误告警，validate 返回 false', async () => {
    mocks.getFormSchemaByCode.mockRejectedValue(new Error('表单不存在'))
    const wrapper = mountRuntime()
    await flushPromises()
    const error = wrapper.find('[data-testid="form-runtime-error"]')
    expect(error.exists()).toBe(true)
    expect(error.text()).toContain('表单不存在')
    expect(await validateOf(wrapper)()).toBe(false)
  })

  it('schema 解析失败展示带原因的告警且不渲染字段', async () => {
    mocks.getFormSchemaByCode.mockResolvedValue({ schemaJson: '{bad' })
    const wrapper = mountRuntime()
    await flushPromises()
    const error = wrapper.find('[data-testid="form-runtime-error"]')
    expect(error.exists()).toBe(true)
    expect(error.text()).toContain('不是合法 JSON')
    expect(wrapper.find('form').exists()).toBe(false)
    expect(await validateOf(wrapper)()).toBe(false)
  })

  it('validate 委托 el-form：通过返回 true，失败返回 false', async () => {
    const wrapper = mountRuntime()
    await flushPromises()
    mocks.formValidate.mockResolvedValueOnce(true)
    expect(await validateOf(wrapper)()).toBe(true)
    mocks.formValidate.mockRejectedValueOnce(new Error('校验失败'))
    expect(await validateOf(wrapper)()).toBe(false)
    expect(mocks.formValidate).toHaveBeenCalledTimes(2)
  })

  it('readonly 禁用全部控件', async () => {
    const wrapper = mountRuntime({ readonly: true, modelValue: { name: '张三' } })
    await flushPromises()
    expect(wrapper.find('[data-prop="name"] input').attributes('disabled')).toBeDefined()
  })

  it('customRender 未注册时展示告警（与 ProForm 一致）', async () => {
    mocks.getFormSchemaByCode.mockResolvedValue({
      schemaJson: JSON.stringify({
        form: [{ prop: 'rich', label: '富文本', control: 'custom', customRender: 'rich-editor' }],
      }),
    })
    const wrapper = mountRuntime()
    await flushPromises()
    expect(wrapper.find('.alert-stub').text()).toContain('自定义控件「rich-editor」未注册')
  })

  it('透传 field-<prop> slot 自定义渲染', async () => {
    const wrapper = mount(FormRuntime, {
      props: { formCode: 'leave_form' },
      slots: { 'field-name': '<span class="custom-slot">自定义姓名</span>' },
      global: { stubs: STUBS },
    })
    await flushPromises()
    expect(wrapper.find('[data-prop="name"] .custom-slot').exists()).toBe(true)
    expect(wrapper.find('[data-prop="name"] input').exists()).toBe(false)
  })
})
