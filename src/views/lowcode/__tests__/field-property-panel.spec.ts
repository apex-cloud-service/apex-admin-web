/**
 * 字段属性面板增强测试
 * ------------------------------------------------------------------
 * 覆盖栅格 span 输入校验、条件/计算表达式 JSON 编辑与解析错误提示、i18n 键输入。
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import FieldPropertyPanel from '../components/FieldPropertyPanel.vue'
import type { FormField } from '@/components/pro/schema'

/** 属性面板依赖的轻量桩（el-input 保留 modelValue/update:modelValue 与属性透传） */
const STUBS = {
  'el-empty': { template: '<div class="empty-stub" />' },
  'el-form': { template: '<form><slot /></form>' },
  'el-form-item': { props: ['label'], template: '<div class="form-item-stub" :data-label="label"><slot /></div>' },
  'el-input': {
    props: ['modelValue', 'type', 'rows', 'placeholder'],
    emits: ['update:modelValue'],
    template:
      '<textarea v-if="type === \'textarea\'" class="el-textarea-stub" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><input v-else class="el-input-stub" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
  },
  'el-select': { template: '<select><slot /></select>' },
  'el-option': { template: '<option />' },
  'el-button': { template: '<button><slot /></button>' },
}

/** 挂载属性面板 */
function mountPanel(field: FormField = { prop: 'name', label: '姓名', control: 'input' }) {
  return mount(FieldPropertyPanel, {
    props: { field, items: [{ control: 'input', label: '单行文本' }] },
    global: { stubs: STUBS },
  })
}

/** 取最近一次 update 事件载荷 */
function lastUpdate(wrapper: ReturnType<typeof mountPanel>): Record<string, unknown> {
  const events = wrapper.emitted('update') ?? []
  return (events[events.length - 1]?.[0] ?? {}) as Record<string, unknown>
}

describe('FieldPropertyPanel 栅格 span', () => {
  it('输入合法 span 回写数字', async () => {
    const wrapper = mountPanel()
    await wrapper.find('[data-testid="form-field-span"]').setValue('12')
    expect(lastUpdate(wrapper)).toEqual({ span: 12 })
    expect(wrapper.find('[data-testid="form-field-span-error"]').exists()).toBe(false)
  })

  it('输入非法 span 提示错误且不回写', async () => {
    const wrapper = mountPanel()
    await wrapper.find('[data-testid="form-field-span"]').setValue('30')
    expect(wrapper.emitted('update')).toBeUndefined()
    expect(wrapper.find('[data-testid="form-field-span-error"]').text()).toContain('1-24 的整数')
  })

  it('清空 span 回写 undefined', async () => {
    const wrapper = mountPanel({ prop: 'name', label: '姓名', control: 'input', span: 12 })
    await wrapper.find('[data-testid="form-field-span"]').setValue('')
    expect(lastUpdate(wrapper)).toEqual({ span: undefined })
  })
})

describe('FieldPropertyPanel 表达式 JSON 编辑', () => {
  it('合法 JSON 对象回写 AST 并清除错误', async () => {
    const wrapper = mountPanel()
    const expr = '{"op":"eq","left":{"field":"status"},"right":{"value":1}}'
    await wrapper.find('[data-testid="form-field-visible-when"]').setValue(expr)
    expect(lastUpdate(wrapper)).toEqual({ visibleWhen: JSON.parse(expr) })
    expect(wrapper.find('[data-testid="form-field-visible-when-error"]').exists()).toBe(false)
  })

  it('非法 JSON 展示解析错误且不回写', async () => {
    const wrapper = mountPanel()
    await wrapper.find('[data-testid="form-field-compute"]').setValue('{bad json')
    expect(wrapper.emitted('update')).toBeUndefined()
    expect(wrapper.find('[data-testid="form-field-compute-error"]').text()).toContain('JSON 解析失败')
  })

  it('JSON 非对象（数组/标量）提示错误且不回写', async () => {
    const wrapper = mountPanel()
    await wrapper.find('[data-testid="form-field-disabled-when"]').setValue('[1,2]')
    expect(wrapper.emitted('update')).toBeUndefined()
    expect(wrapper.find('[data-testid="form-field-disabled-when-error"]').text()).toContain('必须为 JSON 对象')
  })

  it('清空表达式回写 undefined', async () => {
    const wrapper = mountPanel({
      prop: 'name',
      label: '姓名',
      control: 'input',
      requiredWhen: { op: 'eq', left: { field: 'type' }, right: { value: 'a' } },
    })
    const textarea = wrapper.find('[data-testid="form-field-required-when"]')
    expect((textarea.element as HTMLTextAreaElement).value).toContain('"op"')
    await textarea.setValue('')
    expect(lastUpdate(wrapper)).toEqual({ requiredWhen: undefined })
  })
})

describe('FieldPropertyPanel i18n 键', () => {
  it('输入 labelKey/placeholderKey 回写，清空回写 undefined', async () => {
    const wrapper = mountPanel()
    await wrapper.find('[data-testid="form-field-label-key"]').setValue('field.name')
    expect(lastUpdate(wrapper)).toEqual({ labelKey: 'field.name' })
    await wrapper.find('[data-testid="form-field-placeholder-key"]').setValue('field.name.placeholder')
    expect(lastUpdate(wrapper)).toEqual({ placeholderKey: 'field.name.placeholder' })
    await wrapper.find('[data-testid="form-field-label-key"]').setValue('  ')
    expect(lastUpdate(wrapper)).toEqual({ labelKey: undefined })
  })
})
