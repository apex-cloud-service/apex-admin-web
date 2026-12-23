/**
 * 低代码 schema 反序列化白名单校验测试
 * ------------------------------------------------------------------
 * 对齐后端 SchemaJsonValidator 白名单：
 * - 合法 Form/Page JSON 产出对应结构（Page 的 api 为空对象占位）
 * - 未知键、非法枚举、类型不符、缺失必填字段、statusMap value=null、
 *   非正整数 defaultPageSize 均 fail-loud 抛带路径错误
 * - formCode 仅校验类型并在输出中忽略；statusOnValue=null 不写入结果
 */
import { describe, expect, it } from 'vitest'
import { deserializeFormSchema, deserializePageSchema } from '../schema'

describe('deserializeFormSchema', () => {
  it('解析合法表单 schema', () => {
    const result = deserializeFormSchema(
      JSON.stringify({
        key: 'customer_form',
        title: '客户信息',
        form: [
          {
            prop: 'name',
            label: '客户名称',
            control: 'input',
            placeholder: '请输入',
            rules: [{ required: true, message: '必填', trigger: 'blur' }],
          },
          {
            prop: 'level',
            label: '等级',
            control: 'select',
            defaultValue: 'A',
            options: [
              { value: 'A', label: 'A 级' },
              { value: null, label: '未分级' },
            ],
          },
        ],
      }),
    )

    expect(result.key).toBe('customer_form')
    expect(result.title).toBe('客户信息')
    expect(result.form).toHaveLength(2)
    expect(result.form[0]).toMatchObject({ prop: 'name', label: '客户名称', control: 'input' })
    expect(result.form[0].rules?.[0]).toEqual({ required: true, message: '必填', trigger: 'blur' })
    expect(result.form[1].options?.[1].value).toBeNull()
  })

  it('custom 控件必须提供 customRender', () => {
    expect(() =>
      deserializeFormSchema(
        JSON.stringify({
          form: [{ prop: 'x', label: 'X', control: 'custom' }],
        }),
      ),
    ).toThrow('schema 校验失败：form[0].customRender 必须为非空字符串')
  })

  it('拒绝未知顶层键与未知字段键', () => {
    expect(() => deserializeFormSchema(JSON.stringify({ form: [], api: {} }))).toThrow(
      'schema 校验失败：$ 存在不允许的键「api」',
    )
    expect(() =>
      deserializeFormSchema(
        JSON.stringify({
          form: [{ prop: 'a', label: 'A', control: 'input', api: 'x' }],
        }),
      ),
    ).toThrow('schema 校验失败：form[0] 存在不允许的键「api」')
  })

  it('拒绝非法控件枚举与缺失 form', () => {
    expect(() =>
      deserializeFormSchema(
        JSON.stringify({
          form: [{ prop: 'a', label: 'A', control: 'rich-text' }],
        }),
      ),
    ).toThrow('schema 校验失败：form[0].control 必须为')
    expect(() => deserializeFormSchema(JSON.stringify({ title: '无字段' }))).toThrow('schema 校验失败：form 必须为数组')
  })

  it('拒绝非法 JSON、空串与非对象根', () => {
    expect(() => deserializeFormSchema('')).toThrow('表单 schema 校验失败：schemaJson 不能为空')
    expect(() => deserializeFormSchema('{bad')).toThrow('表单 schema 校验失败：schemaJson 不是合法 JSON')
    expect(() => deserializeFormSchema('[]')).toThrow('schema 校验失败：$ 必须是 JSON 对象')
  })

  it('拒绝非法 defaultValue 与 validator', () => {
    expect(() =>
      deserializeFormSchema(
        JSON.stringify({
          form: [{ prop: 'a', label: 'A', control: 'input', defaultValue: { x: 1 } }],
        }),
      ),
    ).toThrow('schema 校验失败：form[0].defaultValue 必须为标量或标量数组')
    expect(() =>
      deserializeFormSchema(
        JSON.stringify({
          form: [{ prop: 'a', label: 'A', control: 'input', rules: [{ validator: 'regex' }] }],
        }),
      ),
    ).toThrow('schema 校验失败：form[0].rules[0].validator 必须为 json 之一')
  })
})

describe('deserializePageSchema', () => {
  /** 最小合法页面 schema */
  function page(overrides: Record<string, unknown> = {}): string {
    return JSON.stringify({
      title: '客户列表',
      columns: [{ prop: 'name', label: '名称' }],
      form: [{ prop: 'name', label: '名称', control: 'input' }],
      ...overrides,
    })
  }

  it('解析合法页面 schema 并输出 api 占位与默认 key', () => {
    const result = deserializePageSchema(
      page({
        formCode: 'customer_form',
        paginated: true,
        defaultPageSize: 20,
        search: [{ prop: 'keyword', label: '关键字', control: 'input' }],
        rowActions: [
          { key: 'edit', label: '编辑', type: 'primary' },
          {
            key: 'toggle',
            label: '启用',
            visibleWhen: 'status-off',
            items: [{ key: 'sub', label: '子项', divided: true }],
          },
        ],
        toolbar: [{ key: 'create', label: '新增', type: 'primary', permission: 'lowcode:page:create' }],
        statusMap: [{ value: 1, label: '启用', type: 'success' }],
        statusProp: 'status',
        statusOnValue: 1,
        messages: { create: '已创建' },
      }),
    )

    expect(result.key).toBe('lowcode-page')
    expect(result.title).toBe('客户列表')
    expect(result.api).toEqual({})
    // formCode 仅走校验、不写入渲染结果，RenderableSchema 上无该字段
    expect((result as unknown as Record<string, unknown>).formCode).toBeUndefined()
    expect(result.paginated).toBe(true)
    expect(result.defaultPageSize).toBe(20)
    expect(result.search).toEqual([{ prop: 'keyword', label: '关键字', control: 'input' }])
    expect(result.rowActions?.[1].visibleWhen).toBe('status-off')
    expect(result.rowActions?.[1].items?.[0]).toEqual({ key: 'sub', label: '子项', divided: true })
    expect(result.statusMap).toEqual([{ value: 1, label: '启用', type: 'success' }])
    expect(result.statusProp).toBe('status')
    expect(result.statusOnValue).toBe(1)
    expect(result.messages).toEqual({ create: '已创建' })
  })

  it('statusOnValue 为 null 时不写入结果，formCode 仍校验类型', () => {
    const result = deserializePageSchema(page({ statusOnValue: null, formCode: 'f' }))
    expect(result.statusOnValue).toBeUndefined()
    expect(() => deserializePageSchema(page({ formCode: 1 }))).toThrow('schema 校验失败：formCode 必须为字符串')
  })

  it('拒绝未知顶层键、缺失 columns/form 与非法 defaultPageSize', () => {
    expect(() => deserializePageSchema(page({ api: {} }))).toThrow('schema 校验失败：$ 存在不允许的键「api」')
    expect(() => deserializePageSchema(JSON.stringify({ form: [] }))).toThrow('schema 校验失败：columns 必须为数组')
    expect(() => deserializePageSchema(JSON.stringify({ columns: [] }))).toThrow('schema 校验失败：form 必须为数组')
    expect(() => deserializePageSchema(page({ defaultPageSize: 0 }))).toThrow(
      'schema 校验失败：defaultPageSize 必须为正整数',
    )
    expect(() => deserializePageSchema(page({ defaultPageSize: 1.5 }))).toThrow(
      'schema 校验失败：defaultPageSize 必须为正整数',
    )
  })

  it('statusMap value 为 null 或缺失时拒绝', () => {
    expect(() => deserializePageSchema(page({ statusMap: [{ value: null, label: '空' }] }))).toThrow(
      'schema 校验失败：statusMap[0].value 不能为 null',
    )
    expect(() => deserializePageSchema(page({ statusMap: [{ label: '空' }] }))).toThrow(
      'schema 校验失败：statusMap[0].value 缺失',
    )
  })

  it('拒绝非法搜索控件、行操作显示条件与消息键', () => {
    expect(() =>
      deserializePageSchema(
        page({
          search: [{ prop: 'a', label: 'A', control: 'number' }],
        }),
      ),
    ).toThrow('schema 校验失败：search[0].control 必须为 input|select|date|datetime 之一')
    expect(() =>
      deserializePageSchema(
        page({
          rowActions: [{ key: 'x', label: 'X', visibleWhen: 'has-perm' }],
        }),
      ),
    ).toThrow('schema 校验失败：rowActions[0].visibleWhen 必须为 always|status-on|status-off 之一')
    expect(() =>
      deserializePageSchema(
        page({
          messages: { delete: '不允许' },
        }),
      ),
    ).toThrow('schema 校验失败：messages 存在不允许的键「delete」')
  })

  it('拒绝非法列格式与自定义控件缺少 customRender', () => {
    expect(() =>
      deserializePageSchema(
        page({
          columns: [{ prop: 'a', label: 'A', format: 'money' }],
        }),
      ),
    ).toThrow('schema 校验失败：columns[0].format 必须为 default|status|datetime 之一')
    expect(() =>
      deserializePageSchema(
        page({
          form: [{ prop: 'a', label: 'A', control: 'custom' }],
        }),
      ),
    ).toThrow('schema 校验失败：form[0].customRender 必须为非空字符串')
  })

  it('合法 dataSource 解析为运行期配置，拒绝外部地址与非法操作', () => {
    const result = deserializePageSchema(
      page({
        dataSource: {
          baseUrl: '/admin-api/v1/customers',
          idField: 'id',
          pageParam: 'page',
          sizeParam: 'size',
          operations: {
            list: { url: '/admin-api/v1/customers', method: 'GET' },
            create: { url: '/admin-api/v1/customers', method: 'POST' },
            update: { url: '/admin-api/v1/customers/{id}', method: 'PUT' },
            remove: { url: '/admin-api/v1/customers/{id}', method: 'DELETE' },
          },
        },
      }),
    )
    expect(result.dataSource?.baseUrl).toBe('/admin-api/v1/customers')
    expect(result.dataSource?.operations?.update?.method).toBe('PUT')

    expect(() =>
      deserializePageSchema(
        page({
          dataSource: { baseUrl: 'https://evil.example/api' },
        }),
      ),
    ).toThrow('dataSource.baseUrl 数据源地址不合法')
    expect(() =>
      deserializePageSchema(
        page({
          dataSource: { baseUrl: '/api/v1/../internal/x' },
        }),
      ),
    ).toThrow('dataSource.baseUrl 数据源地址不合法')
    expect(() =>
      deserializePageSchema(
        page({
          dataSource: { baseUrl: '/api/v1/x', operations: { list: { url: '/api/v1/x', method: 'POST' } } },
        }),
      ),
    ).toThrow('dataSource.operations.list.method 操作 list 不支持方法: POST')
    expect(() =>
      deserializePageSchema(
        page({
          dataSource: { baseUrl: '/api/v1/x', idField: '1bad' },
        }),
      ),
    ).toThrow('dataSource.idField 必须为合法参数名')
  })

  it('空串与非法 JSON 抛出带「页面」上下文的错误', () => {
    expect(() => deserializePageSchema('  ')).toThrow('页面 schema 校验失败：schemaJson 不能为空')
    expect(() => deserializePageSchema('not-json')).toThrow('页面 schema 校验失败：schemaJson 不是合法 JSON')
  })
})
