/**
 * 自定义控件注册表与新增控件测试（FE-034 W3-2）
 * ------------------------------------------------------------------
 * 覆盖三项 W3-2 交付：
 *   1. `registerCustomField` 注册表：幂等保护、未注册告警（不静默回落）
 *   2. `nullable-number` 控件：三态语义（空=不限、有值=限额、min 默认 1 而非 0）
 *   3. `file-upload` 控件：上传成功后把 url 写回字段
 *
 * 为什么这些断言重要：
 *   - W3 曾出现 `tree-select` 声明了但静默回落成 `el-input` 的缺陷（无报错、
 *     功能就是不生效）。自定义控件若同样静默回落，排查成本极高，
 *     因此「未注册必须可见告警」是硬要求。
 *   - 配额字段用普通 number 控件会把「不限」提交成 0，语义错误且后端无法区分，
 *     故 `nullable-number` 的空值初始化必须为 undefined。
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import ProForm from '../ProForm.vue'
import {
  clearCustomFields,
  getCustomField,
  listCustomFields,
  registerCustomField,
  unregisterCustomField,
} from '../custom-fields'
import type { RenderableSchema } from '../schema'

/** 测试用自定义控件：渲染一个可点击按钮，点击后把值设为 'uploaded' */
const ProbeField = defineComponent({
  props: {
    modelValue: { type: null, default: undefined },
    field: { type: Object, default: () => ({}) },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      h(
        'button',
        {
          class: 'probe-field',
          disabled: props.disabled,
          onClick: () => emit('update:modelValue', 'uploaded'),
        },
        'probe',
      )
  },
})

const FORM_STUBS = {
  'el-dialog': { template: '<div><slot /><slot name="footer" /></div>' },
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { template: '<div><slot /></div>' },
  'el-button': { template: '<button><slot /></button>' },
  'el-alert': { template: '<div class="el-alert-stub">{{ title }}</div>', props: ['title', 'description', 'type', 'closable', 'showIcon'] },
}

function mountForm(fields: RenderableSchema['form'], model: Record<string, unknown> = {}, isEdit = false) {
  return mount(ProForm, {
    props: { title: 't', fields, model, rules: {}, isEdit, saving: false, visible: true },
    global: { stubs: FORM_STUBS },
  })
}

describe('自定义控件注册表', () => {
  beforeEach(() => clearCustomFields())
  afterEach(() => clearCustomFields())

  it('注册后可查询到组件', () => {
    registerCustomField('probe', ProbeField)
    expect(getCustomField('probe')).toBe(ProbeField)
    expect(listCustomFields()).toContain('probe')
  })

  it('重复注册同名键抛错（禁止静默覆盖）', () => {
    registerCustomField('probe', ProbeField)
    expect(() => registerCustomField('probe', ProbeField)).toThrow(/已存在/)
  })

  it('空注册键抛错', () => {
    expect(() => registerCustomField('   ', ProbeField)).toThrow(/不能为空/)
  })

  it('注销后查询为 undefined', () => {
    registerCustomField('probe', ProbeField)
    expect(unregisterCustomField('probe')).toBe(true)
    expect(getCustomField('probe')).toBeUndefined()
    // 再次注销返回 false（幂等）
    expect(unregisterCustomField('probe')).toBe(false)
  })

  it('注册键首尾空格被归一化', () => {
    registerCustomField('  probe  ', ProbeField)
    expect(getCustomField('probe')).toBe(ProbeField)
  })
})

describe('ProForm 自定义控件渲染', () => {
  beforeEach(() => clearCustomFields())
  afterEach(() => clearCustomFields())

  it('已注册时渲染真实组件并支持 v-model', async () => {
    registerCustomField('probe', ProbeField)
    const model: Record<string, unknown> = { custom: '' }
    const wrapper = mountForm(
      [{ prop: 'custom', label: '自定义', control: 'custom', customRender: 'probe' }],
      model,
    )
    const btn = wrapper.find('.probe-field')
    expect(btn.exists()).toBe(true)

    await btn.trigger('click')
    expect(model.custom).toBe('uploaded')
  })

  it('未注册时渲染可见告警，而不是静默回落成文本框', () => {
    const wrapper = mountForm([
      { prop: 'custom', label: '自定义', control: 'custom', customRender: 'not-registered' },
    ])
    expect(wrapper.find('.el-alert-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('not-registered')
    expect(wrapper.text()).toContain('未注册')
    // 关键：不得静默渲染成 el-input
    expect(wrapper.find('el-input').exists()).toBe(false)
  })

  it('custom 但未指定 customRender 时也走告警分支', () => {
    const wrapper = mountForm([{ prop: 'custom', label: '自定义', control: 'custom' }])
    expect(wrapper.text()).toContain('未指定')
  })

  it('编辑态且 disabledOnEdit 时自定义控件收到 disabled', () => {
    registerCustomField('probe', ProbeField)
    const wrapper = mountForm(
      [{ prop: 'custom', label: '自定义', control: 'custom', customRender: 'probe', disabledOnEdit: true }],
      {},
      true,
    )
    expect(wrapper.find('.probe-field').attributes()).toHaveProperty('disabled')
  })
})

describe('ProForm nullable-number 控件（配额三态）', () => {
  it('渲染为 el-input-number 且不带步进按钮（与配额原交互一致）', () => {
    const wrapper = mountForm([
      { prop: 'maxUsers', label: '最大用户数', control: 'nullable-number' },
    ])
    const num = wrapper.find('el-input-number')
    expect(num.exists()).toBe(true)
    expect(num.attributes('controls')).toBe('false')
  })

  it('min 默认为 1 而非 0（配额不接受 0，0 与「不限」无法区分）', () => {
    const wrapper = mountForm([
      { prop: 'maxUsers', label: '最大用户数', control: 'nullable-number' },
    ])
    expect(wrapper.find('el-input-number').attributes('min')).toBe('1')
  })

  it('显式 min 优先于默认值', () => {
    const wrapper = mountForm([
      { prop: 'maxUsers', label: '最大用户数', control: 'nullable-number', min: 5 },
    ])
    expect(wrapper.find('el-input-number').attributes('min')).toBe('5')
  })

  it('占位提示说明「留空表示不限制」', () => {
    const wrapper = mountForm([
      { prop: 'maxUsers', label: '最大用户数', control: 'nullable-number' },
    ])
    expect(wrapper.find('el-input-number').attributes('placeholder')).toBe('留空表示不限制')
  })

  it('区别于普通 number：普通 number 的 min 来自字段或空值', () => {
    const plain = mountForm([{ prop: 'qty', label: '数量', control: 'number' }])
    const nullable = mountForm([{ prop: 'qty', label: '数量', control: 'nullable-number' }])
    // 普通 number 未声明 min 时不设 min 属性
    expect(plain.find('el-input-number').attributes('min')).toBeUndefined()
    // nullable-number 强制 min=1
    expect(nullable.find('el-input-number').attributes('min')).toBe('1')
  })
})

describe('ProForm file-upload 控件', () => {
  it('渲染 FileUpload 并把 accept 透传', () => {
    const wrapper = mount(ProForm, {
      props: {
        title: 't',
        fields: [{ prop: 'avatar', label: '头像', control: 'file-upload', accept: 'image/png' }],
        model: {},
        rules: {},
        isEdit: false,
        saving: false,
        visible: true,
      },
      global: { stubs: FORM_STUBS },
    })
    // FileUpload 自身在 stubs 下不渲染内部细节，只断言组件被挂载
    expect(wrapper.findComponent({ name: 'FileUpload' }).exists()).toBe(true)
  })

  it('上传成功把 url 写回字段（不写整个 result 对象）', async () => {
    const model: Record<string, unknown> = { avatar: '' }
    const wrapper = mount(ProForm, {
      props: {
        title: 't',
        fields: [{ prop: 'avatar', label: '头像', control: 'file-upload' }],
        model,
        rules: {},
        isEdit: false,
        saving: false,
        visible: true,
      },
      global: { stubs: FORM_STUBS },
    })
    const upload = wrapper.findComponent({ name: 'FileUpload' })
    await upload.vm.$emit('success', {
      bucketName: 'b',
      objectName: 'o.png',
      url: 'https://cdn/x.png',
      expiresIn: 3600,
    })
    expect(model.avatar).toBe('https://cdn/x.png')
  })
})
