/**
 * Schema 表达式 / 栅格 / i18n 扩展解析测试
 * ------------------------------------------------------------------
 * 覆盖 visibleWhen/disabledWhen/requiredWhen/compute/span/*Key 与根级 titleKey/layout 解析，
 * 以及非法结构（op 白名单、深度 10、args 20、*Key 长度与字符集、span 1..24、layout.columns 1..4）拒绝。
 */
import { describe, expect, it } from 'vitest'
import { deserializeFormSchema, deserializePageSchema } from '../schema'

/** 最小合法表单 schema */
function form(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    title: '客户',
    form: [{ prop: 'name', label: '姓名', control: 'input' }],
    ...overrides,
  })
}

describe('字段表达式与布局扩展解析', () => {
  it('解析 visibleWhen/disabledWhen/requiredWhen/compute/span 与 *Key，保留原始 AST', () => {
    const visibleWhen = { op: 'eq', left: { field: 'status' }, right: { value: 1 } }
    const compute = { fn: 'concat', args: [{ field: 'first' }, { field: 'last' }] }
    const result = deserializeFormSchema(
      form({
        titleKey: 'form.customer.title',
        layout: { columns: 2 },
        form: [
          {
            prop: 'name',
            label: '姓名',
            control: 'input',
            visibleWhen,
            disabledWhen: { op: 'not', left: { field: 'editable' } },
            requiredWhen: { op: 'in', left: { field: 'type' }, right: { value: ['a', 'b'] } },
            compute,
            span: 12,
            titleKey: 'field.title',
            labelKey: 'field.name',
            placeholderKey: 'field.name.placeholder',
            messagesKey: 'field.name.messages',
          },
        ],
      }),
    )
    expect(result.titleKey).toBe('form.customer.title')
    expect(result.layout).toEqual({ columns: 2 })
    const field = result.form[0]
    expect(field.visibleWhen).toEqual(visibleWhen)
    expect(field.disabledWhen).toEqual({ op: 'not', left: { field: 'editable' } })
    expect(field.requiredWhen).toEqual({ op: 'in', left: { field: 'type' }, right: { value: ['a', 'b'] } })
    expect(field.compute).toEqual(compute)
    expect(field.span).toBe(12)
    expect(field.titleKey).toBe('field.title')
    expect(field.labelKey).toBe('field.name')
    expect(field.placeholderKey).toBe('field.name.placeholder')
    expect(field.messagesKey).toBe('field.name.messages')
  })

  it('页面根级支持 titleKey 与 layout', () => {
    const result = deserializePageSchema(
      JSON.stringify({
        title: '客户列表',
        titleKey: 'page.customer.title',
        layout: { columns: 4 },
        columns: [],
        form: [{ prop: 'name', label: '姓名', control: 'input', span: 24 }],
      }),
    )
    expect(result.titleKey).toBe('page.customer.title')
    expect(result.layout).toEqual({ columns: 4 })
    expect(result.form[0].span).toBe(24)
  })

  it('拒绝非法 span 与 layout.columns', () => {
    expect(() => deserializeFormSchema(form({ form: [{ prop: 'a', label: 'A', control: 'input', span: 0 }] }))).toThrow(
      'span 必须为 1-24 的整数',
    )
    expect(() =>
      deserializeFormSchema(form({ form: [{ prop: 'a', label: 'A', control: 'input', span: 25 }] })),
    ).toThrow('span 必须为 1-24 的整数')
    expect(() =>
      deserializeFormSchema(form({ form: [{ prop: 'a', label: 'A', control: 'input', span: 1.5 }] })),
    ).toThrow('span 必须为 1-24 的整数')
    expect(() => deserializeFormSchema(form({ layout: { columns: 0 } }))).toThrow('layout.columns 必须为 1-4 的整数')
    expect(() => deserializeFormSchema(form({ layout: { columns: 5 } }))).toThrow('layout.columns 必须为 1-4 的整数')
    expect(() => deserializeFormSchema(form({ layout: { rows: 2 } }))).toThrow('存在不允许的键「rows」')
  })

  it('拒绝非法 i18n 键（超长、非法字符、非字符串）', () => {
    expect(() => deserializeFormSchema(form({ titleKey: 'a'.repeat(101) }))).toThrow('合法 i18n 键')
    expect(() =>
      deserializeFormSchema(form({ form: [{ prop: 'a', label: 'A', control: 'input', labelKey: 'bad key!' }] })),
    ).toThrow('合法 i18n 键')
    expect(() =>
      deserializeFormSchema(form({ form: [{ prop: 'a', label: 'A', control: 'input', placeholderKey: 123 }] })),
    ).toThrow('必须为字符串')
    expect(() =>
      deserializeFormSchema(form({ form: [{ prop: 'a', label: 'A', control: 'input', messagesKey: '' }] })),
    ).toThrow('合法 i18n 键')
  })

  it('拒绝非法表达式：op 白名单、深度超限、args 超长', () => {
    expect(() =>
      deserializeFormSchema(form({ form: [{ prop: 'a', label: 'A', control: 'input', visibleWhen: { op: 'eval' } }] })),
    ).toThrow('form[0].visibleWhen.op 必须为')

    let deep: Record<string, unknown> = { op: 'eq', left: { field: 'a' }, right: { value: 1 } }
    for (let i = 0; i < 10; i += 1) {
      deep = { op: 'not', left: deep }
    }
    expect(() =>
      deserializeFormSchema(form({ form: [{ prop: 'a', label: 'A', control: 'input', compute: deep }] })),
    ).toThrow('嵌套深度')

    const args = Array.from({ length: 21 }, () => ({ value: 1 }))
    expect(() =>
      deserializeFormSchema(
        form({ form: [{ prop: 'a', label: 'A', control: 'input', disabledWhen: { op: 'and', args } }] }),
      ),
    ).toThrow('最多允许 20 项')
  })
})
