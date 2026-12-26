/**
 * ProForm 表达式运行期测试
 * ------------------------------------------------------------------
 * 覆盖 visibleWhen 隐藏、disabledWhen 禁用、requiredWhen 动态必填、
 * compute 写回（收敛不循环）、span 栅格、*Key i18n 解析与缺失回退。
 */
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import { mount } from '@vue/test-utils'
import type { FormRules } from 'element-plus'
import ProForm from '../ProForm.vue'
import type { FormField } from '../schema'

/** el-col 桩：保留 span 属性用于断言 */
const ElColStub = defineComponent({
  name: 'ElCol',
  props: { span: { type: Number, default: 24 } },
  setup(props, { slots }) {
    return () => h('div', { class: 'el-col-stub', 'data-span': String(props.span) }, slots.default?.())
  },
})

/** 表单控件桩 */
const STUBS = {
  'el-dialog': { template: '<div class="dialog-stub"><slot /><slot name="footer" /></div>' },
  'el-form': { template: '<form><slot /></form>' },
  'el-row': { template: '<div class="el-row-stub"><slot /></div>' },
  'el-col': ElColStub,
  'el-form-item': {
    props: ['label', 'prop', 'required', 'rules'],
    template:
      '<div class="form-item-stub" :data-prop="prop" :data-required="String(required)" :data-label="label" :data-rules="JSON.stringify(rules || [])"><slot /></div>',
  },
  'el-input': {
    props: ['modelValue', 'placeholder', 'disabled'],
    emits: ['update:modelValue'],
    template:
      '<input class="el-input-stub" :value="modelValue" :placeholder="placeholder" :disabled="disabled" @input="$emit(\'update:modelValue\', $event.target.value)" />',
  },
  'el-button': { template: '<button><slot /></button>' },
}

/** 挂载 ProForm（默认弹窗打开、模型可变） */
function mountForm(
  fields: FormField[],
  model: Record<string, unknown>,
  extra: {
    rules?: FormRules
    isEdit?: boolean
    t?: (key: string) => string | undefined
    layout?: { columns?: number }
  } = {},
) {
  return mount(ProForm, {
    props: {
      title: '测试',
      fields,
      model,
      rules: extra.rules ?? {},
      isEdit: extra.isEdit ?? false,
      saving: false,
      visible: true,
      t: extra.t,
      layout: extra.layout,
    },
    global: { stubs: STUBS },
  })
}

describe('ProForm visibleWhen / disabledWhen / requiredWhen', () => {
  it('visibleWhen 为假时隐藏字段，模型变化后显示', async () => {
    const model = reactive<Record<string, unknown>>({ type: 'a', extra: '' })
    const fields: FormField[] = [
      { prop: 'type', label: '类型', control: 'input' },
      {
        prop: 'extra',
        label: '补充',
        control: 'input',
        visibleWhen: { op: 'eq', left: { field: 'type' }, right: { value: 'b' } },
      },
    ]
    const wrapper = mountForm(fields, model)
    expect(wrapper.find('[data-prop="type"]').exists()).toBe(true)
    expect(wrapper.find('[data-prop="extra"]').exists()).toBe(false)

    model.type = 'b'
    await nextTick()
    expect(wrapper.find('[data-prop="extra"]').exists()).toBe(true)
  })

  it('disabledWhen 为真时禁用控件', async () => {
    const model = reactive<Record<string, unknown>>({ locked: true, name: 'x' })
    const fields: FormField[] = [
      {
        prop: 'name',
        label: '姓名',
        control: 'input',
        disabledWhen: { op: 'eq', left: { field: 'locked' }, right: { value: true } },
      },
    ]
    const wrapper = mountForm(fields, model)
    expect(wrapper.find('input').attributes('disabled')).toBeDefined()

    model.locked = false
    await nextTick()
    expect(wrapper.find('input').attributes('disabled')).toBeUndefined()
  })

  it('requiredWhen 为真时动态必填（required 标记与规则）', async () => {
    const model = reactive<Record<string, unknown>>({ enabled: false, name: '' })
    const fields: FormField[] = [
      { prop: 'enabled', label: '启用', control: 'input' },
      {
        prop: 'name',
        label: '姓名',
        control: 'input',
        requiredWhen: { op: 'eq', left: { field: 'enabled' }, right: { value: true } },
      },
    ]
    const wrapper = mountForm(fields, model)
    const item = () => wrapper.find('[data-prop="name"]')
    expect(item().attributes('data-required')).toBe('false')
    expect(item().attributes('data-rules')).toBe('[]')

    model.enabled = true
    await nextTick()
    expect(item().attributes('data-required')).toBe('true')
    const rules = JSON.parse(item().attributes('data-rules') ?? '[]') as Array<{ required?: boolean }>
    expect(rules.some((rule) => rule.required === true)).toBe(true)
  })
})

describe('ProForm compute 计算写回', () => {
  it('模型变化时计算并写回字段值，值相同时不重复写入（不无限循环）', async () => {
    const model = reactive<Record<string, unknown>>({ price: 10, qty: 2, total: 0 })
    const fields: FormField[] = [
      { prop: 'price', label: '单价', control: 'input' },
      { prop: 'qty', label: '数量', control: 'input' },
      {
        prop: 'total',
        label: '合计',
        control: 'input',
        compute: { fn: 'sum', args: [{ field: 'price' }, { field: 'qty' }] },
      },
    ]
    mountForm(fields, model)
    await nextTick()
    expect(model.total).toBe(12)

    model.price = 20
    await nextTick()
    await nextTick()
    expect(model.total).toBe(22)

    model.qty = 5
    await nextTick()
    await nextTick()
    expect(model.total).toBe(25)
  })
})

describe('ProForm span 与 i18n 解析', () => {
  it('字段 span 通过 el-col :span 生效，缺省按 layout.columns 推导', () => {
    const model = reactive<Record<string, unknown>>({ a: '', b: '', c: '' })
    const fields: FormField[] = [
      { prop: 'a', label: 'A', control: 'input', span: 12 },
      { prop: 'b', label: 'B', control: 'input' },
      { prop: 'c', label: 'C', control: 'input' },
    ]
    const wrapper = mountForm(fields, model, { layout: { columns: 2 } })
    const spans = wrapper.findAll('.el-col-stub').map((col) => col.attributes('data-span'))
    expect(spans).toEqual(['12', '12', '12'])
  })

  it('无 span 且无 layout 时默认 24', () => {
    const model = reactive<Record<string, unknown>>({ a: '' })
    const wrapper = mountForm([{ prop: 'a', label: 'A', control: 'input' }], model)
    expect(wrapper.find('.el-col-stub').attributes('data-span')).toBe('24')
  })

  it('labelKey/placeholderKey 通过注入的 t 解析，缺失时回退原文', () => {
    const model = reactive<Record<string, unknown>>({ name: '' })
    const fields: FormField[] = [
      {
        prop: 'name',
        label: '姓名',
        labelKey: 'field.name',
        placeholderKey: 'field.name.placeholder',
        control: 'input',
        placeholder: '请输入姓名',
      },
      {
        prop: 'other',
        label: '备注',
        labelKey: 'field.other.missing',
        control: 'input',
      },
    ]
    const dict: Record<string, string> = { 'field.name': '名称（i18n）' }
    const t = (key: string): string => dict[key] ?? key
    const wrapper = mountForm(fields, model, { t })

    expect(wrapper.find('[data-prop="name"]').attributes('data-label')).toBe('名称（i18n）')
    // placeholderKey 缺失翻译 → 回退字段原 placeholder
    expect(wrapper.find('input').attributes('placeholder')).toBe('请输入姓名')
    // labelKey 缺失翻译 → 回退原 label
    expect(wrapper.find('[data-prop="other"]').attributes('data-label')).toBe('备注')
  })
})
