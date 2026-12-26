/**
 * 低代码 Schema 批次 C 扩展解析测试
 * ------------------------------------------------------------------
 * 覆盖声明式动作、字段事件、选项来源、数据源注册引用与映射字段。
 */
import { describe, expect, it } from 'vitest'
import { deserializeFormSchema, deserializePageSchema } from '../schema'

describe('Schema 批次 C 扩展解析', () => {
  it('解析页面动作、字段事件、选项来源与数据源注册引用', () => {
    const schema = deserializePageSchema(
      JSON.stringify({
        title: '客户',
        columns: [{ prop: 'name', label: '名称' }],
        form: [
          {
            prop: 'status',
            label: '状态',
            control: 'select',
            optionsSource: { type: 'dict', dictCode: 'sys_status' },
            events: { onChange: [{ type: 'message', text: '已变更', level: 'info' }] },
          },
        ],
        dataSource: {
          code: 'customer_api',
          resultPath: 'data.list',
          totalPath: 'data.total',
          paramMap: { keyword: 'name' },
          operations: {
            'custom:approve': {
              url: '/admin-api/v1/customers/{id}/approve',
              method: 'POST',
              permission: 'customer:approve',
            },
          },
        },
        rowActions: [
          {
            key: 'approve',
            label: '审批',
            action: { type: 'api', operation: 'custom:approve', confirm: '确认？' },
          },
        ],
        toolbar: [{ key: 'go', label: '跳转', action: { type: 'navigate', path: '/system/user' } }],
      }),
    )
    expect(schema.dataSource?.code).toBe('customer_api')
    expect(schema.dataSource?.resultPath).toBe('data.list')
    expect(schema.dataSource?.totalPath).toBe('data.total')
    expect(schema.dataSource?.paramMap).toEqual({ keyword: 'name' })
    expect(schema.form[0].optionsSource).toEqual({ type: 'dict', dictCode: 'sys_status' })
    expect(schema.form[0].events?.onChange?.[0]).toMatchObject({ type: 'message', text: '已变更' })
    expect(schema.rowActions?.[0].action).toEqual({ type: 'api', operation: 'custom:approve', confirm: '确认？' })
    expect(schema.toolbar?.[0].action).toEqual({ type: 'navigate', path: '/system/user' })
  })

  it('拒绝非法动作类型', () => {
    expect(() =>
      deserializePageSchema(
        JSON.stringify({
          title: '页面',
          columns: [],
          form: [],
          toolbar: [{ key: 'x', label: 'X', action: { type: 'exec' } }],
        }),
      ),
    ).toThrow('toolbar[0].action.type')
  })

  it('拒绝外部跳转路径', () => {
    expect(() =>
      deserializePageSchema(
        JSON.stringify({
          title: '页面',
          columns: [],
          form: [],
          toolbar: [{ key: 'x', label: 'X', action: { type: 'navigate', path: 'https://evil.example' } }],
        }),
      ),
    ).toThrow('仅允许站内绝对路径')
  })

  it('拒绝数据源缺少 baseUrl 与 code', () => {
    expect(() =>
      deserializePageSchema(
        JSON.stringify({
          title: '页面',
          columns: [],
          form: [],
          dataSource: { idField: 'id' },
        }),
      ),
    ).toThrow('baseUrl')
  })

  it('解析表单字段选项来源与事件并校验字典编码', () => {
    const form = deserializeFormSchema(
      JSON.stringify({
        title: '表单',
        form: [
          {
            prop: 'region',
            label: '区域',
            control: 'select',
            optionsSource: {
              type: 'api',
              api: { url: '/admin-api/v1/customers/options', method: 'GET', permission: 'customer:options' },
            },
          },
        ],
      }),
    )
    expect(form.form[0].optionsSource?.api?.permission).toBe('customer:options')

    expect(() =>
      deserializeFormSchema(
        JSON.stringify({
          title: '表单',
          form: [{ prop: 'status', label: '状态', control: 'select', optionsSource: { type: 'dict' } }],
        }),
      ),
    ).toThrow('dictCode')
  })
})
