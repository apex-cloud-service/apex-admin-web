/**
 * 低代码设计器纯函数模型测试
 * ------------------------------------------------------------------
 * 覆盖表单字段物料添加/移动/删除/必填/选项，以及页面列、搜索、表单、行操作、
 * 工具栏与 dataSource 配置的不可变更新。
 */
import { describe, expect, it } from 'vitest'
import {
  FIELD_PALETTE,
  addColumn,
  addField,
  addPageFormField,
  addRowAction,
  addSearchItem,
  addToolbarAction,
  clearDataSource,
  createField,
  emptyFormSchema,
  emptyPageSchema,
  moveColumn,
  moveField,
  removeColumn,
  removeField,
  serializeSchema,
  setDataSource,
  setDataSourceOperation,
  setFieldRequired,
  updateField,
  updateFieldOptions,
} from '../designer-model'

describe('designer-model 表单操作', () => {
  it('物料清单包含 nullable-number / file-upload / custom', () => {
    const controls = FIELD_PALETTE.map((item) => item.control)
    expect(controls).toContain('nullable-number')
    expect(controls).toContain('file-upload')
    expect(controls).toContain('custom')
  })

  it('custom 字段创建时默认携带 customRender 键', () => {
    const field = createField('custom', [])
    expect(field.control).toBe('custom')
    expect(field.customRender).toBeTruthy()
  })

  it('添加字段生成唯一 prop，移动/删除不修改原对象', () => {
    const base = emptyFormSchema('客户表单')
    const one = addField(base, 'input')
    const two = addField(one, 'select')

    expect(base.form).toHaveLength(0)
    expect(two.form.map((f) => f.prop)).toEqual(['input_1', 'select_2'])
    expect(two.form[1].options).toEqual([{ value: 'option1', label: '选项 1' }])

    const moved = moveField(two, 0, 1)
    expect(moved.form.map((f) => f.prop)).toEqual(['select_2', 'input_1'])
    expect(removeField(moved, 0).form.map((f) => f.prop)).toEqual(['input_1'])
  })

  it('必填切换与选项更新保持 schema 可序列化', () => {
    const schema = addField(emptyFormSchema(), 'select')
    const required = setFieldRequired(schema, 0, true)
    expect(required.form[0].rules?.[0].required).toBe(true)

    const withOptions = updateFieldOptions(required, 0, [
      { value: 'A', label: 'A 级' },
      { value: 1, label: '一级' },
    ])
    expect(withOptions.form[0].options).toHaveLength(2)
    expect(serializeSchema(withOptions)).toContain('"required": true')

    const optional = setFieldRequired(withOptions, 0, false)
    expect(optional.form[0].rules).toBeUndefined()
  })

  it('更新字段属性时忽略越界下标', () => {
    const schema = addField(emptyFormSchema(), 'input')
    expect(updateField(schema, 9, { label: 'x' })).toBe(schema)
  })
})

describe('designer-model 页面操作', () => {
  it('列/搜索/表单/行操作/工具栏可增删移动', () => {
    let schema = addColumn(emptyPageSchema('客户列表'))
    schema = addColumn(schema)
    expect(schema.columns.map((c) => c.prop)).toEqual(['column_1', 'column_2'])
    expect(moveColumn(schema, 1, -1).columns.map((c) => c.prop)).toEqual(['column_2', 'column_1'])
    expect(removeColumn(schema, 0).columns.map((c) => c.prop)).toEqual(['column_2'])

    schema = addSearchItem(schema)
    expect(schema.search?.[0].control).toBe('input')
    schema = addPageFormField(schema, 'textarea')
    expect(schema.form[0].control).toBe('textarea')
    schema = addRowAction(schema)
    expect(schema.rowActions?.[0].key).toBe('action_1')
    schema = addToolbarAction(schema)
    expect(schema.toolbar?.[0].key).toBe('toolbar_1')
  })

  it('dataSource 配置可增量更新、设置操作并清除', () => {
    let schema = setDataSource(emptyPageSchema(), {
      baseUrl: '/admin-api/v1/customers',
      pageParam: 'page',
      sizeParam: 'size',
    })
    expect(schema.dataSource?.baseUrl).toBe('/admin-api/v1/customers')

    schema = setDataSourceOperation(schema, 'update', {
      url: '/admin-api/v1/customers/{id}',
      method: 'PUT',
    })
    expect(schema.dataSource?.operations?.update?.method).toBe('PUT')

    schema = setDataSourceOperation(schema, 'update', undefined)
    expect(schema.dataSource?.operations).toBeUndefined()

    const cleared = clearDataSource(schema)
    expect(cleared.dataSource).toBeUndefined()
  })
})
