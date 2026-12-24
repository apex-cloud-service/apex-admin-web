/**
 * 页面 schema 解析与白名单校验
 * ------------------------------------------------------------------
 * 负责将页面/表单 JSON 反序列化为类型化 schema，并对键白名单、枚举、
 * 标量类型和低代码数据源 URL 做 fail-loud 校验；类型定义见 `./schema`。
 */
import type {
  DataSourceOperation,
  FieldControl,
  FieldOption,
  FieldRule,
  FormField,
  FormSchemaJson,
  PageDataSource,
  RenderableSchema,
  RowAction,
  RowActionItem,
  SearchField,
  StatusMapEntry,
  TableColumn,
  ToolbarAction,
} from './schema'

/** 判断值是否为普通 JSON 对象 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 判断值是否为标量（字符串/数字/布尔/null） */
function isScalar(value: unknown): value is string | number | boolean | null {
  return value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
}

/** 判断值是否为有限数字 */
function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** 断言为 JSON 对象，否则带路径抛错 */
function expectObject(value: unknown, path: string): Record<string, unknown> {
  if (!isPlainObject(value)) {
    throw new Error(`schema 校验失败：${path} 必须是 JSON 对象`)
  }
  return value
}

/** 断言键全部在白名单内，否则带路径抛错 */
function allowKeys(obj: Record<string, unknown>, allowed: readonly string[], path: string): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      throw new Error(`schema 校验失败：${path} 存在不允许的键「${key}」`)
    }
  }
}

/** 断言必填非空字符串 */
function requireNonEmptyString(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`schema 校验失败：${path} 必须为非空字符串`)
  }
  return value
}

/** 读取可选字符串，类型不符则抛错（null 视为未声明，与后端校验口径一致） */
function optionalString(value: unknown, path: string): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(`schema 校验失败：${path} 必须为字符串`)
  }
  return value
}

/** 读取可选布尔，类型不符则抛错（null 视为未声明） */
function optionalBoolean(value: unknown, path: string): boolean | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'boolean') {
    throw new Error(`schema 校验失败：${path} 必须为布尔值`)
  }
  return value
}

/** 读取可选数字，类型不符则抛错（null 视为未声明） */
function optionalNumber(value: unknown, path: string): number | undefined {
  if (value === undefined || value === null) return undefined
  if (!isFiniteNumber(value)) {
    throw new Error(`schema 校验失败：${path} 必须为数字`)
  }
  return value
}

/** 断言必填数组 */
function requireArray(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`schema 校验失败：${path} 必须为数组`)
  }
  return value
}

/** 校验取值在枚举内 */
function expectEnum<T extends string>(value: unknown, values: readonly T[], path: string): T {
  if (typeof value !== 'string' || !values.includes(value as T)) {
    throw new Error(`schema 校验失败：${path} 必须为 ${values.join('|')} 之一`)
  }
  return value as T
}

/** 读取可选枚举值（null 视为未声明） */
function optionalEnum<T extends string>(value: unknown, values: readonly T[], path: string): T | undefined {
  if (value === undefined || value === null) return undefined
  return expectEnum(value, values, path)
}

/** 校验标量（可选 null 控制） */
function expectScalar(value: unknown, path: string, allowNull: boolean): string | number | boolean | null {
  if (value === null && !allowNull) {
    throw new Error(`schema 校验失败：${path} 不能为 null`)
  }
  if (!isScalar(value)) {
    throw new Error(`schema 校验失败：${path} 必须为标量（字符串/数字/布尔）`)
  }
  return value
}

/** 控件白名单 */
const FIELD_CONTROLS: readonly FieldControl[] = [
  'input',
  'textarea',
  'number',
  'nullable-number',
  'select',
  'switch',
  'date',
  'datetime',
  'tree-select',
  'file-upload',
  'tags',
  'custom',
]

/** 标签颜色类型枚举 */
const TAG_TYPES = ['success', 'info', 'warning', 'danger', 'primary'] as const

/** 按钮类型枚举 */
const BUTTON_TYPES = ['primary', 'success', 'warning', 'danger', 'info'] as const

/** 列渲染格式枚举 */
const COLUMN_FORMATS = ['default', 'status', 'datetime'] as const

/** 校验规则触发时机枚举 */
const RULE_TRIGGERS = ['blur', 'change'] as const

/** 内置校验器名枚举 */
const RULE_VALIDATORS = ['json'] as const

/** 行操作显示条件枚举 */
const ROW_VISIBLE_WHEN = ['always', 'status-on', 'status-off'] as const

/** 搜索控件枚举 */
const SEARCH_CONTROLS = ['input', 'select', 'date', 'datetime'] as const

/** 解析选项数组（递归 children） */
function parseOptions(raw: unknown, path: string): FieldOption[] {
  return requireArray(raw, path).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['value', 'label', 'children'], p)
    if (!('value' in obj)) {
      throw new Error(`schema 校验失败：${p}.value 缺失`)
    }
    expectScalar(obj.value, `${p}.value`, true)
    const option: FieldOption = {
      // 后端允许 option.value 为 null；原样透传，运行时按值匹配
      value: obj.value as FieldOption['value'],
      label: requireNonEmptyString(obj.label, `${p}.label`),
    }
    if (obj.children !== undefined && obj.children !== null) {
      option.children = parseOptions(obj.children, `${p}.children`)
    }
    return option
  })
}

/** 解析校验规则数组 */
function parseRules(raw: unknown, path: string): FieldRule[] {
  return requireArray(raw, path).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['required', 'message', 'pattern', 'trigger', 'validator', 'min', 'max'], p)
    const rule: FieldRule = {}
    const required = optionalBoolean(obj.required, `${p}.required`)
    if (required !== undefined) rule.required = required
    const message = optionalString(obj.message, `${p}.message`)
    if (message !== undefined) rule.message = message
    const pattern = optionalString(obj.pattern, `${p}.pattern`)
    if (pattern !== undefined) rule.pattern = pattern
    const trigger = optionalEnum(obj.trigger, RULE_TRIGGERS, `${p}.trigger`)
    if (trigger !== undefined) rule.trigger = trigger
    const validator = optionalEnum(obj.validator, RULE_VALIDATORS, `${p}.validator`)
    if (validator !== undefined) rule.validator = validator
    const min = optionalNumber(obj.min, `${p}.min`)
    if (min !== undefined) rule.min = min
    const max = optionalNumber(obj.max, `${p}.max`)
    if (max !== undefined) rule.max = max
    return rule
  })
}

/** 解析表单字段数组 */
function parseFields(raw: unknown, path: string): FormField[] {
  return requireArray(raw, path).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(
      obj,
      [
        'prop',
        'label',
        'control',
        'placeholder',
        'accept',
        'disabledOnEdit',
        'formOnly',
        'filterable',
        'customRender',
        'defaultValue',
        'options',
        'rules',
        'min',
        'max',
        'activeValue',
        'inactiveValue',
      ],
      p,
    )
    const control = expectEnum(obj.control, FIELD_CONTROLS, `${p}.control`)
    const field: FormField = {
      prop: requireNonEmptyString(obj.prop, `${p}.prop`),
      label: requireNonEmptyString(obj.label, `${p}.label`),
      control,
    }
    const placeholder = optionalString(obj.placeholder, `${p}.placeholder`)
    if (placeholder !== undefined) field.placeholder = placeholder
    const accept = optionalString(obj.accept, `${p}.accept`)
    if (accept !== undefined) field.accept = accept
    const disabledOnEdit = optionalBoolean(obj.disabledOnEdit, `${p}.disabledOnEdit`)
    if (disabledOnEdit !== undefined) field.disabledOnEdit = disabledOnEdit
    const formOnly = optionalBoolean(obj.formOnly, `${p}.formOnly`)
    if (formOnly !== undefined) field.formOnly = formOnly
    const filterable = optionalBoolean(obj.filterable, `${p}.filterable`)
    if (filterable !== undefined) field.filterable = filterable
    const customRenderRaw = obj.customRender
    if (control === 'custom') {
      field.customRender = requireNonEmptyString(customRenderRaw, `${p}.customRender`)
    } else if (customRenderRaw !== undefined && customRenderRaw !== null) {
      field.customRender = optionalString(customRenderRaw, `${p}.customRender`)
    }
    if (obj.defaultValue !== undefined) {
      const d = obj.defaultValue
      const scalarOk = isScalar(d)
      const scalarArrayOk = Array.isArray(d) && d.every((v) => isScalar(v))
      if (!scalarOk && !scalarArrayOk) {
        throw new Error(`schema 校验失败：${p}.defaultValue 必须为标量或标量数组`)
      }
      field.defaultValue = d
    }
    if (obj.options !== undefined && obj.options !== null) field.options = parseOptions(obj.options, `${p}.options`)
    if (obj.rules !== undefined && obj.rules !== null) field.rules = parseRules(obj.rules, `${p}.rules`)
    const min = optionalNumber(obj.min, `${p}.min`)
    if (min !== undefined) field.min = min
    const max = optionalNumber(obj.max, `${p}.max`)
    if (max !== undefined) field.max = max
    if (obj.activeValue !== undefined && obj.activeValue !== null) {
      expectScalar(obj.activeValue, `${p}.activeValue`, false)
      field.activeValue = obj.activeValue as string | number | boolean
    }
    if (obj.inactiveValue !== undefined && obj.inactiveValue !== null) {
      expectScalar(obj.inactiveValue, `${p}.inactiveValue`, false)
      field.inactiveValue = obj.inactiveValue as string | number | boolean
    }
    return field
  })
}

/** 解析表格列数组 */
function parseColumns(raw: unknown, path: string): TableColumn[] {
  return requireArray(raw, path).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['prop', 'label', 'width', 'minWidth', 'fixed', 'showOverflowTooltip', 'format', 'unit', 'slot'], p)
    const col: TableColumn = {
      prop: requireNonEmptyString(obj.prop, `${p}.prop`),
      label: requireNonEmptyString(obj.label, `${p}.label`),
    }
    const width = optionalNumber(obj.width, `${p}.width`)
    if (width !== undefined) col.width = width
    const minWidth = optionalNumber(obj.minWidth, `${p}.minWidth`)
    if (minWidth !== undefined) col.minWidth = minWidth
    const fixed = optionalEnum(obj.fixed, ['left', 'right'] as const, `${p}.fixed`)
    if (fixed !== undefined) col.fixed = fixed
    const showOverflowTooltip = optionalBoolean(obj.showOverflowTooltip, `${p}.showOverflowTooltip`)
    if (showOverflowTooltip !== undefined) col.showOverflowTooltip = showOverflowTooltip
    const format = optionalEnum(obj.format, COLUMN_FORMATS, `${p}.format`)
    if (format !== undefined) col.format = format
    const unit = optionalString(obj.unit, `${p}.unit`)
    if (unit !== undefined) col.unit = unit
    const slot = optionalString(obj.slot, `${p}.slot`)
    if (slot !== undefined) col.slot = slot
    return col
  })
}

/** 解析搜索项数组 */
function parseSearch(raw: unknown, path: string): SearchField[] {
  return requireArray(raw, path).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['prop', 'label', 'control', 'placeholder', 'options', 'width'], p)
    const field: SearchField = {
      prop: requireNonEmptyString(obj.prop, `${p}.prop`),
      label: requireNonEmptyString(obj.label, `${p}.label`),
      control: expectEnum(obj.control, SEARCH_CONTROLS, `${p}.control`),
    }
    const placeholder = optionalString(obj.placeholder, `${p}.placeholder`)
    if (placeholder !== undefined) field.placeholder = placeholder
    if (obj.options !== undefined && obj.options !== null) field.options = parseOptions(obj.options, `${p}.options`)
    const width = optionalNumber(obj.width, `${p}.width`)
    if (width !== undefined) field.width = width
    return field
  })
}

/** 解析行操作（仅字符串枚举，不接受函数） */
function parseRowActions(raw: unknown, path: string): RowAction[] {
  return requireArray(raw, path).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['key', 'label', 'type', 'permission', 'visibleWhen', 'items', 'labelOn', 'labelOff'], p)
    const action: RowAction = {
      key: requireNonEmptyString(obj.key, `${p}.key`),
      label: requireNonEmptyString(obj.label, `${p}.label`),
    }
    const type = optionalEnum(obj.type, BUTTON_TYPES, `${p}.type`)
    if (type !== undefined) action.type = type
    const permission = optionalString(obj.permission, `${p}.permission`)
    if (permission !== undefined) action.permission = permission
    const visibleWhen = optionalEnum(obj.visibleWhen, ROW_VISIBLE_WHEN, `${p}.visibleWhen`)
    if (visibleWhen !== undefined) action.visibleWhen = visibleWhen
    if (obj.items !== undefined && obj.items !== null) {
      action.items = requireArray(obj.items, `${p}.items`).map((sub, j) => {
        const sp = `${p}.items[${j}]`
        const subObj = expectObject(sub, sp)
        allowKeys(subObj, ['key', 'label', 'divided'], sp)
        const subItem: RowActionItem = {
          key: requireNonEmptyString(subObj.key, `${sp}.key`),
          label: requireNonEmptyString(subObj.label, `${sp}.label`),
        }
        const divided = optionalBoolean(subObj.divided, `${sp}.divided`)
        if (divided !== undefined) subItem.divided = divided
        return subItem
      })
    }
    const labelOn = optionalString(obj.labelOn, `${p}.labelOn`)
    if (labelOn !== undefined) action.labelOn = labelOn
    const labelOff = optionalString(obj.labelOff, `${p}.labelOff`)
    if (labelOff !== undefined) action.labelOff = labelOff
    return action
  })
}

/** 解析工具栏按钮数组 */
function parseToolbar(raw: unknown, path: string): ToolbarAction[] {
  return requireArray(raw, path).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['key', 'label', 'type', 'permission', 'icon'], p)
    const btn: ToolbarAction = {
      key: requireNonEmptyString(obj.key, `${p}.key`),
      label: requireNonEmptyString(obj.label, `${p}.label`),
    }
    const type = optionalEnum(obj.type, BUTTON_TYPES, `${p}.type`)
    if (type !== undefined) btn.type = type
    const permission = optionalString(obj.permission, `${p}.permission`)
    if (permission !== undefined) btn.permission = permission
    const icon = optionalString(obj.icon, `${p}.icon`)
    if (icon !== undefined) btn.icon = icon
    return btn
  })
}

/** 解析状态映射数组 */
function parseStatusMap(raw: unknown, path: string): StatusMapEntry[] {
  return requireArray(raw, path).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['value', 'label', 'type'], p)
    if (!('value' in obj)) {
      throw new Error(`schema 校验失败：${p}.value 缺失`)
    }
    const scalar = expectScalar(obj.value, `${p}.value`, false)
    const entry: StatusMapEntry = {
      value: scalar as string | number | boolean,
      label: requireNonEmptyString(obj.label, `${p}.label`),
    }
    const type = optionalEnum(obj.type, TAG_TYPES, `${p}.type`)
    if (type !== undefined) entry.type = type
    return entry
  })
}

/** 解析 JSON 文本为未知结构（非法 JSON 抛错并带上下文） */
function parseJsonText(json: string, kind: string): unknown {
  if (typeof json !== 'string' || json.trim() === '') {
    throw new Error(`${kind} schema 校验失败：schemaJson 不能为空`)
  }
  try {
    return JSON.parse(json) as unknown
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    throw new Error(`${kind} schema 校验失败：schemaJson 不是合法 JSON（${detail}）`)
  }
}

/**
 * 反序列化并严格校验表单 schema JSON。
 * ------------------------------------------------------------------
 * 校验规则对齐后端 `SchemaJsonValidator` 白名单，遇到未知键、类型不符、
 * 非法枚举或缺失必填字段时 fail-loud 抛出带字段路径的错误。
 * @param json 表单 `schemaJson` 原文字符串
 * @returns 纯数据 `FormSchemaJson`（`key`/`title`/`form`）
 */
export function deserializeFormSchema(json: string): FormSchemaJson {
  const root = expectObject(parseJsonText(json, '表单'), '$')
  allowKeys(root, ['key', 'title', 'form'], '$')
  const result: FormSchemaJson = { form: parseFields(root.form, 'form') }
  const key = optionalString(root.key, 'key')
  if (key !== undefined) result.key = key
  const title = optionalString(root.title, 'title')
  if (title !== undefined) result.title = title
  return result
}

/**
 * 反序列化并严格校验页面 schema JSON，产出可渲染 schema。
 * ------------------------------------------------------------------
 * 校验规则对齐后端 `SchemaJsonValidator` 白名单；页面 JSON 仅含纯数据，
 * 产出 `RenderableSchema` 的 `api` 为空对象占位，由调用方（如渲染页/设计器）
 * 注入真实数据源适配器；预览场景不注入即不发起任何请求。
 * `formCode` 为后端允许的关联字段，此处在输出中忽略。
 * @param json 页面 `schemaJson` 原文字符串
 * @returns 可直接交给 ProPage 的 RenderableSchema（`api` 为空对象）
 */
export function deserializePageSchema(json: string): RenderableSchema {
  const root = expectObject(parseJsonText(json, '页面'), '$')
  allowKeys(
    root,
    [
      'formCode',
      'key',
      'title',
      'paginated',
      'defaultPageSize',
      'columns',
      'search',
      'form',
      'rowActions',
      'toolbar',
      'statusMap',
      'statusProp',
      'statusOnValue',
      'messages',
      'dataSource',
    ],
    '$',
  )
  // formCode 仅允许出现在 JSON 中，渲染期不使用；仍校验其类型
  optionalString(root.formCode, 'formCode')
  const keyRaw = optionalString(root.key, 'key')
  const titleRaw = optionalString(root.title, 'title')
  const result: RenderableSchema = {
    key: keyRaw ?? 'lowcode-page',
    title: titleRaw ?? '',
    columns: parseColumns(root.columns, 'columns'),
    form: parseFields(root.form, 'form'),
    api: {},
  }
  const paginated = optionalBoolean(root.paginated, 'paginated')
  if (paginated !== undefined) result.paginated = paginated
  if (root.defaultPageSize !== undefined) {
    if (!isFiniteNumber(root.defaultPageSize) || !Number.isInteger(root.defaultPageSize) || root.defaultPageSize <= 0) {
      throw new Error('schema 校验失败：defaultPageSize 必须为正整数')
    }
    result.defaultPageSize = root.defaultPageSize
  }
  if (root.search !== undefined && root.search !== null) result.search = parseSearch(root.search, 'search')
  if (root.rowActions !== undefined && root.rowActions !== null)
    result.rowActions = parseRowActions(root.rowActions, 'rowActions')
  if (root.toolbar !== undefined && root.toolbar !== null) result.toolbar = parseToolbar(root.toolbar, 'toolbar')
  if (root.statusMap !== undefined && root.statusMap !== null)
    result.statusMap = parseStatusMap(root.statusMap, 'statusMap')
  const statusProp = optionalString(root.statusProp, 'statusProp')
  if (statusProp !== undefined) result.statusProp = statusProp
  if (root.statusOnValue !== undefined) {
    const v = expectScalar(root.statusOnValue, 'statusOnValue', true)
    if (v !== null) result.statusOnValue = v
  }
  if (root.messages !== undefined && root.messages !== null) {
    const obj = expectObject(root.messages, 'messages')
    allowKeys(obj, ['create', 'update', 'remove', 'toggle'], 'messages')
    const messages: NonNullable<RenderableSchema['messages']> = {}
    for (const k of ['create', 'update', 'remove', 'toggle'] as const) {
      const v = optionalString(obj[k], `messages.${k}`)
      if (v !== undefined) messages[k] = v
    }
    result.messages = messages
  }
  if (root.dataSource !== undefined && root.dataSource !== null) {
    result.dataSource = parseDataSource(root.dataSource, 'dataSource')
    if (result.dataSource.idField !== undefined) result.idField = result.dataSource.idField
  }
  return result
}

const DATA_SOURCE_PARAM_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/

/**
 * 判定低代码数据源地址是否为安全同源路径。
 *
 * 只负责拒绝外部地址、反斜杠、空白、敏感前缀 `/internal/`，以及明文或百分号编码
 * （含多重编码）的小写/大写绕过路径穿越；非法百分号编码直接判为不安全。
 * 同源前缀（`/api/`、`/admin-api/`）由调用方追加校验。
 *
 * @param url 待校验地址
 * @returns true 表示安全可用
 */
export function isSafeLowcodeUrl(url: string): boolean {
  if (url === '' || /\s/.test(url) || url.includes('\0')) return false
  let probe = url
  for (let i = 0; i < 3; i += 1) {
    let next: string
    try {
      next = decodeURIComponent(probe)
    } catch {
      return false
    }
    if (next === probe) break
    probe = next
  }
  for (const text of [url.toLowerCase(), probe.toLowerCase()]) {
    if (
      text.includes('://') ||
      text.startsWith('//') ||
      text.includes('..') ||
      text.includes('\\') ||
      text.includes('javascript:') ||
      text.includes('/internal/') ||
      /\s/.test(text)
    ) {
      return false
    }
  }
  return true
}

/** 校验数据源地址为同源安全路径（与后端 SchemaJsonValidator 保持一致） */
function assertSafeDataSourceUrl(url: string, path: string): void {
  if (!isSafeLowcodeUrl(url)) {
    throw new Error(`schema 校验失败：${path} 数据源地址不合法`)
  }
  if (!url.startsWith('/api/') && !url.startsWith('/admin-api/')) {
    throw new Error(`schema 校验失败：${path} 数据源地址必须使用 /api/ 或 /admin-api/ 同源路径`)
  }
}

/** 解析页面运行期数据源配置 */
function parseDataSource(raw: unknown, path: string): PageDataSource {
  const obj = expectObject(raw, path)
  allowKeys(obj, ['baseUrl', 'operations', 'idField', 'pageParam', 'sizeParam'], path)
  const baseUrl = requireNonEmptyString(obj.baseUrl, `${path}.baseUrl`)
  assertSafeDataSourceUrl(baseUrl, `${path}.baseUrl`)
  const dataSource: PageDataSource = { baseUrl }
  for (const key of ['idField', 'pageParam', 'sizeParam'] as const) {
    if (obj[key] !== undefined) {
      const value = requireNonEmptyString(obj[key], `${path}.${key}`)
      if (!DATA_SOURCE_PARAM_NAME.test(value)) {
        throw new Error(`schema 校验失败：${path}.${key} 必须为合法参数名`)
      }
      dataSource[key] = value
    }
  }
  if (obj.operations !== undefined) {
    const operationsRaw = expectObject(obj.operations, `${path}.operations`)
    const allowedOperations = ['list', 'page', 'create', 'update', 'remove', 'toggleStatus'] as const
    allowKeys(operationsRaw, allowedOperations, `${path}.operations`)
    const operations: NonNullable<PageDataSource['operations']> = {}
    for (const op of allowedOperations) {
      if (operationsRaw[op] === undefined) continue
      const opPath = `${path}.operations.${op}`
      const opObj = expectObject(operationsRaw[op], opPath)
      allowKeys(opObj, ['url', 'method'], opPath)
      const url = requireNonEmptyString(opObj.url, `${opPath}.url`)
      assertSafeDataSourceUrl(url, `${opPath}.url`)
      const method = requireNonEmptyString(opObj.method, `${opPath}.method`)
      const allowedMethods: Record<(typeof allowedOperations)[number], string[]> = {
        list: ['GET'],
        page: ['GET'],
        create: ['POST'],
        update: ['PUT', 'PATCH'],
        remove: ['DELETE'],
        toggleStatus: ['POST', 'PUT'],
      }
      if (!allowedMethods[op].includes(method)) {
        throw new Error(`schema 校验失败：${opPath}.method 操作 ${op} 不支持方法: ${method}`)
      }
      operations[op] = { url, method: method as DataSourceOperation['method'] }
    }
    dataSource.operations = operations
  }
  return dataSource
}
