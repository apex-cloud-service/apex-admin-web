/**
 * 低代码可视化设计器纯函数模型
 * ------------------------------------------------------------------
 * 提供表单字段与页面区块的不可变增删改排序、必填/选项处理、dataSource 配置操作，
 * 供设计器页面调用并便于独立单元测试。
 */
import type {
  DataSourceOperation,
  FieldControl,
  FormField,
  FormSchemaJson,
  PageDataSource,
  PageSchemaJson,
  RowActionJson,
  SearchField,
  StatusMapEntry,
  TableColumn,
  ToolbarAction,
} from '@/components/pro/schema'

/** 表单物料清单（可视化设计器左侧面板） */
export const FIELD_PALETTE: Array<{ control: FieldControl; label: string }> = [
  { control: 'input', label: '单行文本' },
  { control: 'textarea', label: '多行文本' },
  { control: 'number', label: '数字' },
  { control: 'nullable-number', label: '可空数字' },
  { control: 'select', label: '下拉选择' },
  { control: 'switch', label: '开关' },
  { control: 'date', label: '日期' },
  { control: 'datetime', label: '日期时间' },
  { control: 'tree-select', label: '树选择' },
  { control: 'file-upload', label: '文件上传' },
  { control: 'tags', label: '标签' },
  { control: 'custom', label: '自定义' },
]

/** 页面设计器可添加的操作类型 */
export const PAGE_OPERATIONS: Array<keyof NonNullable<PageDataSource['operations']>> = [
  'list',
  'page',
  'create',
  'update',
  'remove',
  'toggleStatus',
]

/** 稳定序列化 schema（2 空格缩进） */
export function serializeSchema(schema: FormSchemaJson | PageSchemaJson): string {
  return JSON.stringify(schema, null, 2)
}

/** 创建空表单 schema */
export function emptyFormSchema(title = '新建表单'): FormSchemaJson {
  return { title, form: [] }
}

/** 创建空页面 schema */
export function emptyPageSchema(title = '新建页面'): PageSchemaJson {
  return { title, columns: [], form: [] }
}

/** 生成唯一字段 prop */
function nextProp(existing: string[], prefix: string): string {
  let index = existing.length + 1
  let candidate = `${prefix}_${index}`
  while (existing.includes(candidate)) {
    index += 1
    candidate = `${prefix}_${index}`
  }
  return candidate
}

/** 按控件创建新字段（带基础默认配置） */
export function createField(control: FieldControl, existingProps: string[]): FormField {
  const prop = nextProp(existingProps, control === 'tree-select' ? 'tree' : control)
  const labelMap: Record<FieldControl, string> = {
    input: '单行文本',
    textarea: '多行文本',
    number: '数字',
    'nullable-number': '可空数字',
    select: '下拉选择',
    switch: '开关',
    date: '日期',
    datetime: '日期时间',
    'tree-select': '树选择',
    'file-upload': '文件上传',
    tags: '标签',
    custom: '自定义',
  }
  const field: FormField = { prop, label: labelMap[control], control }
  if (control === 'select' || control === 'tree-select' || control === 'tags') {
    field.options = [{ value: 'option1', label: '选项 1' }]
  }
  if (control === 'input' || control === 'textarea') {
    field.placeholder = '请输入'
  }
  if (control === 'select' || control === 'tree-select') {
    field.placeholder = '请选择'
  }
  if (control === 'tree-select') {
    field.filterable = true
  }
  if (control === 'switch') {
    field.activeValue = true
    field.inactiveValue = false
  }
  if (control === 'custom') {
    // custom 控件必须提供 customRender 注册键，默认给一个占位键由属性面板修改
    field.customRender = 'custom_1'
  }
  return field
}

/** 表单：添加字段 */
export function addField(schema: FormSchemaJson, control: FieldControl): FormSchemaJson {
  const field = createField(
    control,
    schema.form.map((item) => item.prop),
  )
  return { ...schema, form: [...schema.form, field] }
}

/** 表单：更新字段 */
export function updateField(schema: FormSchemaJson, index: number, patch: Partial<FormField>): FormSchemaJson {
  if (index < 0 || index >= schema.form.length) return schema
  return {
    ...schema,
    form: schema.form.map((field, i) => (i === index ? { ...field, ...patch } : field)),
  }
}

/** 表单：删除字段 */
export function removeField(schema: FormSchemaJson, index: number): FormSchemaJson {
  return { ...schema, form: schema.form.filter((_, i) => i !== index) }
}

/** 表单：移动字段 */
export function moveField(schema: FormSchemaJson, index: number, direction: -1 | 1): FormSchemaJson {
  const target = index + direction
  if (index < 0 || index >= schema.form.length || target < 0 || target >= schema.form.length) return schema
  const form = [...schema.form]
  const [item] = form.splice(index, 1)
  form.splice(target, 0, item)
  return { ...schema, form }
}

/** 表单：复制字段（生成唯一 prop 并插入到原字段之后） */
export function duplicateField(schema: FormSchemaJson, index: number): FormSchemaJson {
  const field = schema.form[index]
  if (!field) return schema
  const prop = nextProp(
    schema.form.map((item) => item.prop),
    field.control === 'tree-select' ? 'tree' : field.control,
  )
  const copy: FormField = { ...JSON.parse(JSON.stringify(field)), prop }
  const form = [...schema.form]
  form.splice(index + 1, 0, copy)
  return { ...schema, form }
}

/** 表单：追加字段副本（粘贴场景，自动生成唯一 prop） */
export function appendFieldCopy(schema: FormSchemaJson, field: FormField): FormSchemaJson {
  const prop = nextProp(
    schema.form.map((item) => item.prop),
    field.control === 'tree-select' ? 'tree' : field.control,
  )
  const copy: FormField = { ...JSON.parse(JSON.stringify(field)), prop }
  return { ...schema, form: [...schema.form, copy] }
}

/** 表单：拖拽重排字段 */
export function reorderField(schema: FormSchemaJson, from: number, to: number): FormSchemaJson {
  if (from === to || from < 0 || to < 0 || from >= schema.form.length || to >= schema.form.length) return schema
  const form = [...schema.form]
  const [item] = form.splice(from, 1)
  form.splice(to, 0, item)
  return { ...schema, form }
}

/** 表单：设置字段是否必填 */
export function setFieldRequired(schema: FormSchemaJson, index: number, required: boolean): FormSchemaJson {
  const field = schema.form[index]
  if (!field) return schema
  const rules = (field.rules ?? []).filter((rule) => rule.required !== true)
  if (required) {
    rules.unshift({ required: true, message: `请输入${field.label}`, trigger: 'blur' })
  }
  const nextField: FormField = { ...field }
  if (rules.length > 0) {
    nextField.rules = rules
  } else {
    nextField.rules = undefined
  }
  return updateField(schema, index, nextField)
}

/** 表单：更新字段选项 */
export function updateFieldOptions(
  schema: FormSchemaJson,
  index: number,
  options: FormField['options'],
): FormSchemaJson {
  const field = schema.form[index]
  if (!field) return schema
  const nextField: FormField = { ...field, options }
  return updateField(schema, index, nextField)
}

/** 页面：内嵌表单添加字段 */
export function addPageFormField(schema: PageSchemaJson, control: FieldControl): PageSchemaJson {
  const field = createField(
    control,
    schema.form.map((item) => item.prop),
  )
  return { ...schema, form: [...schema.form, field] }
}

/** 页面：内嵌表单更新字段 */
export function updatePageFormField(schema: PageSchemaJson, index: number, patch: Partial<FormField>): PageSchemaJson {
  if (index < 0 || index >= schema.form.length) return schema
  return { ...schema, form: schema.form.map((field, i) => (i === index ? { ...field, ...patch } : field)) }
}

/** 页面：内嵌表单删除字段 */
export function removePageFormField(schema: PageSchemaJson, index: number): PageSchemaJson {
  return { ...schema, form: schema.form.filter((_, i) => i !== index) }
}

/** 页面：内嵌表单移动字段 */
export function movePageFormField(schema: PageSchemaJson, index: number, direction: -1 | 1): PageSchemaJson {
  const target = index + direction
  if (index < 0 || index >= schema.form.length || target < 0 || target >= schema.form.length) return schema
  const form = [...schema.form]
  const [item] = form.splice(index, 1)
  form.splice(target, 0, item)
  return { ...schema, form }
}

/** 页面：拖拽重排内嵌表单字段 */
export function reorderPageFormField(schema: PageSchemaJson, from: number, to: number): PageSchemaJson {
  if (from === to || from < 0 || to < 0 || from >= schema.form.length || to >= schema.form.length) return schema
  const form = [...schema.form]
  const [item] = form.splice(from, 1)
  form.splice(to, 0, item)
  return { ...schema, form }
}

/** 页面：添加列 */
export function addColumn(schema: PageSchemaJson): PageSchemaJson {
  const prop = nextProp(
    schema.columns.map((c) => c.prop),
    'column',
  )
  return {
    ...schema,
    columns: [...schema.columns, { prop, label: `列 ${schema.columns.length + 1}` }],
  }
}

/** 页面：更新列 */
export function updateColumn(schema: PageSchemaJson, index: number, patch: Partial<TableColumn>): PageSchemaJson {
  if (index < 0 || index >= schema.columns.length) return schema
  return {
    ...schema,
    columns: schema.columns.map((col, i) => (i === index ? { ...col, ...patch } : col)),
  }
}

/** 页面：删除列 */
export function removeColumn(schema: PageSchemaJson, index: number): PageSchemaJson {
  return { ...schema, columns: schema.columns.filter((_, i) => i !== index) }
}

/** 页面：移动列 */
export function moveColumn(schema: PageSchemaJson, index: number, direction: -1 | 1): PageSchemaJson {
  const target = index + direction
  if (index < 0 || index >= schema.columns.length || target < 0 || target >= schema.columns.length) return schema
  const columns = [...schema.columns]
  const [item] = columns.splice(index, 1)
  columns.splice(target, 0, item)
  return { ...schema, columns }
}

/** 页面：添加搜索项 */
export function addSearchItem(schema: PageSchemaJson): PageSchemaJson {
  const prop = nextProp(
    (schema.search ?? []).map((s) => s.prop),
    'search',
  )
  const item: SearchField = { prop, label: `搜索 ${(schema.search ?? []).length + 1}`, control: 'input' }
  return { ...schema, search: [...(schema.search ?? []), item] }
}

/** 页面：更新搜索项 */
export function updateSearchItem(schema: PageSchemaJson, index: number, patch: Partial<SearchField>): PageSchemaJson {
  const current = schema.search ?? []
  if (index < 0 || index >= current.length) return schema
  return {
    ...schema,
    search: current.map((item, i) => (i === index ? { ...item, ...patch } : item)),
  }
}

/** 页面：删除搜索项 */
export function removeSearchItem(schema: PageSchemaJson, index: number): PageSchemaJson {
  const search = (schema.search ?? []).filter((_, i) => i !== index)
  const next: PageSchemaJson = { ...schema }
  if (search.length > 0) next.search = search
  else delete next.search
  return next
}

/** 页面：添加行操作 */
export function addRowAction(schema: PageSchemaJson): PageSchemaJson {
  const existing = (schema.rowActions ?? []).map((a) => a.key)
  const key = nextProp(existing, 'action')
  const action: RowActionJson = { key, label: `操作 ${(schema.rowActions ?? []).length + 1}`, type: 'primary' }
  return { ...schema, rowActions: [...(schema.rowActions ?? []), action] }
}

/** 页面：更新行操作 */
export function updateRowAction(schema: PageSchemaJson, index: number, patch: Partial<RowActionJson>): PageSchemaJson {
  const current = schema.rowActions ?? []
  if (index < 0 || index >= current.length) return schema
  return {
    ...schema,
    rowActions: current.map((action, i) => (i === index ? { ...action, ...patch } : action)),
  }
}

/** 页面：删除行操作 */
export function removeRowAction(schema: PageSchemaJson, index: number): PageSchemaJson {
  const rowActions = (schema.rowActions ?? []).filter((_, i) => i !== index)
  const next: PageSchemaJson = { ...schema }
  if (rowActions.length > 0) next.rowActions = rowActions
  else delete next.rowActions
  return next
}

/** 页面：添加工具栏按钮 */
export function addToolbarAction(schema: PageSchemaJson): PageSchemaJson {
  const existing = (schema.toolbar ?? []).map((a) => a.key)
  const key = nextProp(existing, 'toolbar')
  const action: ToolbarAction = { key, label: `按钮 ${(schema.toolbar ?? []).length + 1}`, type: 'primary' }
  return { ...schema, toolbar: [...(schema.toolbar ?? []), action] }
}

/** 页面：更新工具栏按钮 */
export function updateToolbarAction(
  schema: PageSchemaJson,
  index: number,
  patch: Partial<ToolbarAction>,
): PageSchemaJson {
  const current = schema.toolbar ?? []
  if (index < 0 || index >= current.length) return schema
  return {
    ...schema,
    toolbar: current.map((action, i) => (i === index ? { ...action, ...patch } : action)),
  }
}

/** 页面：删除工具栏按钮 */
export function removeToolbarAction(schema: PageSchemaJson, index: number): PageSchemaJson {
  const toolbar = (schema.toolbar ?? []).filter((_, i) => i !== index)
  const next: PageSchemaJson = { ...schema }
  if (toolbar.length > 0) next.toolbar = toolbar
  else delete next.toolbar
  return next
}

/** 页面：添加状态映射条目 */
export function addStatusMapEntry(schema: PageSchemaJson): PageSchemaJson {
  const existing = schema.statusMap ?? []
  const value = existing.length + 1
  const entry: StatusMapEntry = { value, label: `状态 ${value}`, type: 'info' }
  return { ...schema, statusMap: [...existing, entry] }
}

/** 页面：更新状态映射条目 */
export function updateStatusMapEntry(
  schema: PageSchemaJson,
  index: number,
  patch: Partial<StatusMapEntry>,
): PageSchemaJson {
  const current = schema.statusMap ?? []
  if (index < 0 || index >= current.length) return schema
  return {
    ...schema,
    statusMap: current.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)),
  }
}

/** 页面：删除状态映射条目 */
export function removeStatusMapEntry(schema: PageSchemaJson, index: number): PageSchemaJson {
  const statusMap = (schema.statusMap ?? []).filter((_, i) => i !== index)
  const next: PageSchemaJson = { ...schema }
  if (statusMap.length > 0) next.statusMap = statusMap
  else delete next.statusMap
  return next
}

/** 页面：设置数据源基础信息 */
export function setDataSource(
  schema: PageSchemaJson,
  patch: Partial<Omit<PageDataSource, 'operations'>>,
): PageSchemaJson {
  const current: PageDataSource = schema.dataSource ?? { baseUrl: '' }
  return { ...schema, dataSource: { ...current, ...patch } }
}

/** 页面：移除数据源配置 */
export function clearDataSource(schema: PageSchemaJson): PageSchemaJson {
  const next: PageSchemaJson = { ...schema }
  delete next.dataSource
  return next
}

/** 页面：设置数据源操作配置 */
export function setDataSourceOperation(
  schema: PageSchemaJson,
  operation: keyof NonNullable<PageDataSource['operations']>,
  config: DataSourceOperation | undefined,
): PageSchemaJson {
  const current: PageDataSource = schema.dataSource ?? { baseUrl: '' }
  const operations = { ...(current.operations ?? {}) }
  if (config) operations[operation] = config
  else delete operations[operation]
  const next: PageDataSource = { ...current }
  if (Object.keys(operations).length > 0) next.operations = operations
  else delete next.operations
  return { ...schema, dataSource: next }
}

/** 数据源操作缺省方法 */
export function defaultOperationMethod(
  operation: keyof NonNullable<PageDataSource['operations']>,
): DataSourceOperation['method'] {
  switch (operation) {
    case 'list':
    case 'page':
      return 'GET'
    case 'create':
    case 'toggleStatus':
      return 'POST'
    case 'update':
      return 'PUT'
    case 'remove':
      return 'DELETE'
  }
}

/** 某操作允许的 HTTP 方法 */
export function allowedOperationMethods(
  operation: keyof NonNullable<PageDataSource['operations']>,
): DataSourceOperation['method'][] {
  switch (operation) {
    case 'list':
    case 'page':
      return ['GET']
    case 'create':
      return ['POST']
    case 'update':
      return ['PUT', 'PATCH']
    case 'remove':
      return ['DELETE']
    case 'toggleStatus':
      return ['POST', 'PUT']
  }
}
