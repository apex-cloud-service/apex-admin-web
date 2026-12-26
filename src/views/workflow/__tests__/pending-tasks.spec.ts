/**
 * 待办任务办理表单集成测试
 * ------------------------------------------------------------------
 * 覆盖：
 * - 任务带 formCode 时按 formData 回填并渲染 FormRuntime，提交时校验并携带 formData JSON 字符串
 * - formData 非法 JSON 时告警并按空表单处理
 * - 任务无 formCode 时保持原有行为（不加载表单、completeTask 仅传任务与意见）
 * - 表单校验失败时阻断提交
 * - 表单加载失败时阻断提交
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, inject, provide } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  getMyPendingTasks: vi.fn(),
  completeTask: vi.fn(),
  getWorkflowInstanceDetail: vi.fn(),
  rollbackTask: vi.fn(),
  transferTask: vi.fn(),
  delegateTask: vi.fn(),
  listUsers: vi.fn(),
  getFormSchemaByCode: vi.fn(),
  showError: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  formValidate: vi.fn(),
}))

vi.mock('@/api/workflow', () => ({
  getMyPendingTasks: mocks.getMyPendingTasks,
  completeTask: mocks.completeTask,
  getWorkflowInstanceDetail: mocks.getWorkflowInstanceDetail,
  rollbackTask: mocks.rollbackTask,
  transferTask: mocks.transferTask,
  delegateTask: mocks.delegateTask,
}))
vi.mock('@/api/lowcode', () => ({ getFormSchemaByCode: mocks.getFormSchemaByCode }))
vi.mock('@/api/user', () => ({ listUsers: mocks.listUsers }))
vi.mock('@/utils/request', () => ({ showError: mocks.showError }))
vi.mock('element-plus/es/components/message/index.mjs', () => ({
  ElMessage: { success: mocks.success, warning: mocks.warning, error: mocks.error },
}))

import PendingTasks from '../monitor/PendingTasks.vue'

/** el-form 桩：暴露 validate（仅 FormRuntime 会调用） */
const ElFormStub = defineComponent({
  name: 'ElForm',
  props: ['model', 'rules'],
  setup(_, { expose, slots }) {
    expose({ validate: () => mocks.formValidate() })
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

/** 表格桩：向列注入行数据 */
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
  'el-table': ElTableStub,
  'el-table-column': ElTableColumnStub,
  'el-button': { template: '<button><slot /></button>' },
  'el-tag': { template: '<span><slot /></span>' },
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
  Pagination: { template: '<div />' },
}

/** 合法表单 schema */
const LEAVE_SCHEMA = JSON.stringify({
  title: '请假申请',
  form: [
    { prop: 'name', label: '姓名', control: 'input' },
    { prop: 'days', label: '天数', control: 'number', defaultValue: 1 },
  ],
})

/** 带表单的待办任务 */
const FORM_TASK = {
  id: 11,
  instanceId: 21,
  taskName: '部门经理审批',
  status: 'PENDING',
  formCode: 'leave_form',
  formData: JSON.stringify({ name: '张三', days: 2 }),
}

/** 按文本查找按钮 */
function findButton(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((item) => item.text().trim() === text)
}

/** 打开办理对话框 */
async function openCompleteDialog(wrapper: ReturnType<typeof mount>) {
  await flushPromises()
  await findButton(wrapper, '办理')!.trigger('click')
  await flushPromises()
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getMyPendingTasks.mockResolvedValue({ list: [FORM_TASK], total: 1 })
  mocks.completeTask.mockResolvedValue(undefined)
  mocks.getFormSchemaByCode.mockResolvedValue({ schemaJson: LEAVE_SCHEMA })
  mocks.formValidate.mockResolvedValue(true)
  mocks.listUsers.mockResolvedValue({ list: [], total: 0 })
})

describe('待办任务办理：低代码表单集成', () => {
  it('带 formCode 时回填并渲染表单，提交时携带 formData JSON 字符串', async () => {
    const wrapper = mount(PendingTasks, { global: { stubs: STUBS } })
    await openCompleteDialog(wrapper)

    expect(mocks.getFormSchemaByCode).toHaveBeenCalledWith('leave_form')
    const dialog = wrapper.find('.dialog-stub')
    expect(dialog.text()).toContain('leave_form')
    expect(dialog.text()).toContain('姓名')
    const nameInput = dialog.find('[data-prop="name"] input')
    expect((nameInput.element as HTMLInputElement).value).toBe('张三')

    await nameInput.setValue('李四')
    await flushPromises()
    await findButton(wrapper, '通过并提交')!.trigger('click')
    await flushPromises()

    expect(mocks.formValidate).toHaveBeenCalled()
    expect(mocks.completeTask).toHaveBeenCalledTimes(1)
    const [taskId, comment, formDataJson] = mocks.completeTask.mock.calls[0]
    expect(taskId).toBe(11)
    expect(comment).toBeUndefined()
    expect(JSON.parse(formDataJson)).toEqual({ name: '李四', days: 2 })
    expect(mocks.success).toHaveBeenCalledWith('任务已办理')
  })

  it('formData 为非法 JSON 时告警并按空表单处理', async () => {
    mocks.getMyPendingTasks.mockResolvedValue({
      list: [{ ...FORM_TASK, formData: '{bad' }],
      total: 1,
    })
    const wrapper = mount(PendingTasks, { global: { stubs: STUBS } })
    await openCompleteDialog(wrapper)

    expect(mocks.warning).toHaveBeenCalledWith(expect.stringContaining('表单数据'))
    expect((wrapper.find('[data-prop="name"] input').element as HTMLInputElement).value).toBe('')

    await findButton(wrapper, '通过并提交')!.trigger('click')
    await flushPromises()
    const [, , formDataJson] = mocks.completeTask.mock.calls[0]
    expect(JSON.parse(formDataJson)).toEqual({ name: '', days: 1 })
  })

  it('无 formCode 时保持原有行为：不加载表单，completeTask 仅传任务与意见', async () => {
    mocks.getMyPendingTasks.mockResolvedValue({
      list: [{ id: 12, instanceId: 22, taskName: '普通审批', status: 'PENDING' }],
      total: 1,
    })
    const wrapper = mount(PendingTasks, { global: { stubs: STUBS } })
    await openCompleteDialog(wrapper)

    expect(mocks.getFormSchemaByCode).not.toHaveBeenCalled()
    expect(wrapper.find('.dialog-stub [data-prop="name"]').exists()).toBe(false)
    await wrapper.find('.dialog-stub textarea').setValue('同意')
    await findButton(wrapper, '通过并提交')!.trigger('click')
    await flushPromises()
    expect(mocks.completeTask.mock.calls[0]).toEqual([12, '同意'])
  })

  it('表单校验失败时阻断提交', async () => {
    mocks.formValidate.mockRejectedValue(new Error('校验失败'))
    const wrapper = mount(PendingTasks, { global: { stubs: STUBS } })
    await openCompleteDialog(wrapper)

    await findButton(wrapper, '通过并提交')!.trigger('click')
    await flushPromises()
    expect(mocks.completeTask).not.toHaveBeenCalled()
    expect(mocks.warning).toHaveBeenCalledWith('请先完善表单后再提交')
  })

  it('表单加载失败时阻断提交', async () => {
    mocks.getFormSchemaByCode.mockRejectedValue(new Error('表单不存在'))
    const wrapper = mount(PendingTasks, { global: { stubs: STUBS } })
    await openCompleteDialog(wrapper)

    expect(wrapper.find('[data-testid="form-runtime-error"]').exists()).toBe(true)
    await findButton(wrapper, '通过并提交')!.trigger('click')
    await flushPromises()
    expect(mocks.completeTask).not.toHaveBeenCalled()
  })
})
