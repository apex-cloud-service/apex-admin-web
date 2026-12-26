/**
 * 低代码设计器增强纯函数测试
 * ------------------------------------------------------------------
 * 覆盖字段克隆/粘贴副本/拖拽重排与页面内嵌表单字段重排。
 */
import { describe, expect, it } from 'vitest'
import {
  addField,
  appendFieldCopy,
  duplicateField,
  emptyFormSchema,
  emptyPageSchema,
  reorderField,
  reorderPageFormField,
  addPageFormField,
} from '../designer-model'

describe('designer-model 增强操作', () => {
  it('克隆字段生成唯一 prop 并插入到原字段之后', () => {
    const base = addField(addField(emptyFormSchema(), 'input'), 'select')
    const duplicated = duplicateField(base, 0)
    expect(duplicated.form).toHaveLength(3)
    expect(duplicated.form[1].control).toBe(duplicated.form[0].control)
    expect(duplicated.form[1].prop).not.toBe(duplicated.form[0].prop)
    expect(new Set(duplicated.form.map((field) => field.prop)).size).toBe(3)
  })

  it('粘贴字段副本追加到末尾并生成唯一 prop', () => {
    const base = addField(emptyFormSchema(), 'textarea')
    const pasted = appendFieldCopy(base, base.form[0])
    expect(pasted.form).toHaveLength(2)
    expect(pasted.form[1].prop).not.toBe(pasted.form[0].prop)
    expect(pasted.form[1].control).toBe('textarea')
  })

  it('拖拽重排字段调整顺序', () => {
    const base = addField(addField(addField(emptyFormSchema(), 'input'), 'number'), 'switch')
    const reordered = reorderField(base, 0, 2)
    expect(reordered.form.map((field) => field.control)).toEqual(['number', 'switch', 'input'])
  })

  it('非法下标重排保持原 schema 不变', () => {
    const base = addField(emptyFormSchema(), 'input')
    expect(reorderField(base, 0, 5)).toBe(base)
    expect(reorderField(base, -1, 0)).toBe(base)
  })

  it('页面内嵌表单字段拖拽重排', () => {
    const base = addPageFormField(addPageFormField(emptyPageSchema(), 'input'), 'date')
    const reordered = reorderPageFormField(base, 1, 0)
    expect(reordered.form.map((field) => field.control)).toEqual(['date', 'input'])
  })
})
