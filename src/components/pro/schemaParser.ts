/**
 * 页面 schema 解析与白名单校验
 * ------------------------------------------------------------------
 * 负责将页面/表单 JSON 反序列化为类型化 schema，并对键白名单、枚举、
 * 标量类型和低代码数据源 URL 做 fail-loud 校验；类型定义见 `./schema`。
 */
import type {
  ActionDef,
  DataSourceOperation,
  FieldControl,
  FieldEvents,
  FieldOption,
  FieldRule,
  FormField,
  FormSchemaJson,
  OptionsSource,
  PageDataSource,
  RenderableSchema,
  RowAction,
  RowActionItem,
  SearchField,
  StatusMapEntry,
  SchemaLayout,
  TableColumn,
  ToolbarAction,
} from './schema'
import { validateExpressionAst } from './expression'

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

/** 顶层集合数组最大长度（form/columns/search/rowActions/toolbar） */
const MAX_COLLECTION_SIZE = 200

/** 选项每一层数组最大长度 */
const MAX_OPTIONS_PER_LEVEL = 500

/** 选项最大嵌套深度（根 options 为第 1 层） */
const MAX_OPTIONS_DEPTH = 3

/** 断言必填数组且长度不超过上限 */
function requireArrayWithLimit(value: unknown, path: string, max: number): unknown[] {
  const arr = requireArray(value, path)
  if (arr.length > max) {
    throw new Error(`schema 校验失败：${path} 最多允许 ${max} 项`)
  }
  return arr
}

/** 生成用于判重的标量键（区分类型，避免 1 与 '1' 误判相同） */
function scalarKey(value: unknown): string {
  if (value === null) return 'null'
  return `${typeof value}:${String(value)}`
}

/** 校验数组内某标量字段唯一，重复时在重复项路径抛错 */
function assertUnique(seen: Set<string>, value: unknown, path: string, label: string): void {
  const key = scalarKey(value)
  if (seen.has(key)) {
    throw new Error(`schema 校验失败：${path} ${label}重复`)
  }
  seen.add(key)
}

/** i18n 键最大长度 */
const MAX_I18N_KEY_LENGTH = 100

/** i18n 键字符集（与后端校验一致） */
const I18N_KEY_PATTERN = /^[A-Za-z0-9_.:-]+$/

/** 字段栅格 span 范围 */
const MIN_SPAN = 1
const MAX_SPAN = 24

/** 根级布局列数范围 */
const MIN_LAYOUT_COLUMNS = 1
const MAX_LAYOUT_COLUMNS = 4

/**
 * 读取可选 i18n 键：长度 ≤ 100 且仅允许 `[A-Za-z0-9_.:-]`（null 视为未声明）。
 * @param value 原始值
 * @param path 字段路径
 * @returns 合法键或 undefined
 */
function optionalI18nKey(value: unknown, path: string): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(`schema 校验失败：${path} 必须为字符串`)
  }
  if (value.length > MAX_I18N_KEY_LENGTH || !I18N_KEY_PATTERN.test(value)) {
    throw new Error(
      `schema 校验失败：${path} 必须为合法 i18n 键（最长 ${MAX_I18N_KEY_LENGTH} 字符，仅允许字母数字及 _.:-）`,
    )
  }
  return value
}

/**
 * 读取可选栅格 span：整数且位于 1..24。
 * @param value 原始值
 * @param path 字段路径
 * @returns span 或 undefined
 */
function optionalSpan(value: unknown, path: string): number | undefined {
  if (value === undefined || value === null) return undefined
  if (!isFiniteNumber(value) || !Number.isInteger(value) || value < MIN_SPAN || value > MAX_SPAN) {
    throw new Error(`schema 校验失败：${path} 必须为 ${MIN_SPAN}-${MAX_SPAN} 的整数`)
  }
  return value
}

/**
 * 解析根级布局配置 `{ columns?: 1..4 }`。
 * @param raw 原始值
 * @param path 字段路径
 * @returns 布局配置
 */
function parseLayout(raw: unknown, path: string): SchemaLayout {
  const obj = expectObject(raw, path)
  allowKeys(obj, ['columns'], path)
  const layout: SchemaLayout = {}
  if (obj.columns !== undefined && obj.columns !== null) {
    const columns = obj.columns
    if (
      !isFiniteNumber(columns) ||
      !Number.isInteger(columns) ||
      columns < MIN_LAYOUT_COLUMNS ||
      columns > MAX_LAYOUT_COLUMNS
    ) {
      throw new Error(`schema 校验失败：${path}.columns 必须为 ${MIN_LAYOUT_COLUMNS}-${MAX_LAYOUT_COLUMNS} 的整数`)
    }
    layout.columns = columns
  }
  return layout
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

/** 动作类型枚举 */
const ACTION_KINDS = ['api', 'navigate', 'openForm', 'startWorkflow', 'message'] as const

/** 动作对象字段白名单 */
const ACTION_KEYS = [
  'type',
  'permission',
  'confirm',
  'successMessage',
  'operation',
  'path',
  'formCode',
  'mode',
  'workflowCode',
  'level',
  'text',
] as const

/** 打开表单模式枚举 */
const OPEN_FORM_MODES = ['create', 'edit', 'view'] as const

/** 消息级别枚举 */
const MESSAGE_LEVELS = ['info', 'success', 'warning', 'error'] as const

/** 字段事件名白名单 */
const EVENT_KEYS = ['onChange', 'onBlur'] as const

/** 选项来源字段白名单 */
const OPTIONS_SOURCE_KEYS = ['type', 'dictCode', 'api'] as const

/** 选项来源类型枚举 */
const OPTIONS_SOURCE_TYPES = ['static', 'dict', 'api'] as const

/** 动作操作名模式 */
const ACTION_OPERATION_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*(:[A-Za-z_][A-Za-z0-9_]*)?$/

/** 数据源编码模式 */
const DATA_SOURCE_CODE_PATTERN = /^[A-Za-z_][A-Za-z0-9_:-]{0,99}$/

/** 点分路径模式 */
const DATA_SOURCE_PATH_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/

/** 单字段事件最大动作数 */
const MAX_ACTIONS_PER_EVENT = 20

/** 数据源参数映射最大条目数 */
const MAX_PARAM_MAP_ENTRIES = 50

/** 动作文案最大长度 */
const MAX_ACTION_TEXT_LENGTH = 200

/** 校验动作文案长度 */
function assertActionTextLength(value: unknown, path: string): void {
  if (typeof value === 'string' && value.length > MAX_ACTION_TEXT_LENGTH) {
    throw new Error(`schema 校验失败：${path} 长度不能超过 ${MAX_ACTION_TEXT_LENGTH}`)
  }
}

/** 校验站内跳转路径 */
function assertInternalPath(value: string, path: string): void {
  if (
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('://') ||
    value.includes('..') ||
    value.includes('\\') ||
    /\s/.test(value) ||
    value.length > 200
  ) {
    throw new Error(`schema 校验失败：${path} 仅允许站内绝对路径（以 / 开头且不含 ..、协议或空白）`)
  }
}

/** 解析声明式动作对象 */
function parseAction(raw: unknown, path: string): ActionDef {
  const obj = expectObject(raw, path)
  allowKeys(obj, ACTION_KEYS, path)
  const type = expectEnum(obj.type, ACTION_KINDS, `${path}.type`)
  const action: ActionDef = { type }
  const permission = optionalString(obj.permission, `${path}.permission`)
  if (permission !== undefined) action.permission = permission
  const confirm = optionalString(obj.confirm, `${path}.confirm`)
  if (confirm !== undefined) {
    assertActionTextLength(confirm, `${path}.confirm`)
    action.confirm = confirm
  }
  const successMessage = optionalString(obj.successMessage, `${path}.successMessage`)
  if (successMessage !== undefined) {
    assertActionTextLength(successMessage, `${path}.successMessage`)
    action.successMessage = successMessage
  }
  switch (type) {
    case 'api': {
      const operation = requireNonEmptyString(obj.operation, `${path}.operation`)
      if (!ACTION_OPERATION_PATTERN.test(operation)) {
        throw new Error(`schema 校验失败：${path}.operation 操作名格式不合法：${operation}`)
      }
      action.operation = operation
      break
    }
    case 'navigate': {
      const target = requireNonEmptyString(obj.path, `${path}.path`)
      assertInternalPath(target, `${path}.path`)
      action.path = target
      break
    }
    case 'openForm': {
      action.formCode = requireNonEmptyString(obj.formCode, `${path}.formCode`)
      const mode = optionalEnum(obj.mode, OPEN_FORM_MODES, `${path}.mode`)
      if (mode !== undefined) action.mode = mode
      break
    }
    case 'startWorkflow': {
      action.workflowCode = requireNonEmptyString(obj.workflowCode, `${path}.workflowCode`)
      break
    }
    case 'message': {
      const level = optionalEnum(obj.level, MESSAGE_LEVELS, `${path}.level`)
      if (level !== undefined) action.level = level
      const text = requireNonEmptyString(obj.text, `${path}.text`)
      assertActionTextLength(text, `${path}.text`)
      action.text = text
      break
    }
  }
  return action
}

/** 解析字段事件配置 */
function parseEvents(raw: unknown, path: string): FieldEvents {
  const obj = expectObject(raw, path)
  allowKeys(obj, EVENT_KEYS, path)
  const events: FieldEvents = {}
  for (const eventName of EVENT_KEYS) {
    if (obj[eventName] === undefined) continue
    const eventPath = `${path}.${eventName}`
    const arr = requireArrayWithLimit(obj[eventName], eventPath, MAX_ACTIONS_PER_EVENT)
    events[eventName] = arr.map((item, i) => parseAction(item, `${eventPath}[${i}]`))
  }
  return events
}

/** 解析字段选项来源配置 */
function parseOptionsSource(raw: unknown, path: string): OptionsSource {
  const obj = expectObject(raw, path)
  allowKeys(obj, OPTIONS_SOURCE_KEYS, path)
  const type = expectEnum(obj.type, OPTIONS_SOURCE_TYPES, `${path}.type`)
  const dictCode = optionalString(obj.dictCode, `${path}.dictCode`)
  const source: OptionsSource = { type }
  if (dictCode !== undefined) source.dictCode = dictCode
  if (type === 'dict') {
    source.dictCode = requireNonEmptyString(obj.dictCode, `${path}.dictCode`)
  }
  if (type === 'api') {
    const apiPath = `${path}.api`
    const apiObj = expectObject(obj.api, apiPath)
    allowKeys(apiObj, ['url', 'method', 'permission'], apiPath)
    const url = requireNonEmptyString(apiObj.url, `${apiPath}.url`)
    assertSafeDataSourceUrl(url, `${apiPath}.url`, 'id')
    const method = requireNonEmptyString(apiObj.method, `${apiPath}.method`)
    if (method !== 'GET') {
      throw new Error(`schema 校验失败：${apiPath}.method 选项来源仅支持 GET 方法`)
    }
    const permission = optionalString(apiObj.permission, `${apiPath}.permission`)
    source.api = { url, method: 'GET', ...(permission !== undefined ? { permission } : {}) }
  }
  return source
}

/**
 * 解析选项数组（递归 children）。
 * @param raw 原始选项数组
 * @param path 当前数组的字段路径
 * @param depth 当前层级（根 options 为 1）
 */
function parseOptions(raw: unknown, path: string, depth = 1): FieldOption[] {
  if (depth > MAX_OPTIONS_DEPTH) {
    throw new Error(`schema 校验失败：${path} 选项嵌套最多 ${MAX_OPTIONS_DEPTH} 层`)
  }
  const seenValues = new Set<string>()
  return requireArrayWithLimit(raw, path, MAX_OPTIONS_PER_LEVEL).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['value', 'label', 'children'], p)
    if (!('value' in obj)) {
      throw new Error(`schema 校验失败：${p}.value 缺失`)
    }
    expectScalar(obj.value, `${p}.value`, true)
    assertUnique(seenValues, obj.value, `${p}.value`, '选项值')
    const option: FieldOption = {
      // 后端允许 option.value 为 null；原样透传，运行时按值匹配
      value: obj.value as FieldOption['value'],
      label: requireNonEmptyString(obj.label, `${p}.label`),
    }
    if (obj.children !== undefined && obj.children !== null) {
      if (depth >= MAX_OPTIONS_DEPTH) {
        throw new Error(`schema 校验失败：${p}.children 选项嵌套最多 ${MAX_OPTIONS_DEPTH} 层`)
      }
      option.children = parseOptions(obj.children, `${p}.children`, depth + 1)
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
    if (pattern !== undefined) {
      try {
        // 仅校验正则可编译性，不保留编译结果
        new RegExp(pattern)
      } catch {
        throw new Error(`schema 校验失败：${p}.pattern 不是合法正则`)
      }
      rule.pattern = pattern
    }
    const trigger = optionalEnum(obj.trigger, RULE_TRIGGERS, `${p}.trigger`)
    if (trigger !== undefined) rule.trigger = trigger
    const validator = optionalEnum(obj.validator, RULE_VALIDATORS, `${p}.validator`)
    if (validator !== undefined) rule.validator = validator
    const min = optionalNumber(obj.min, `${p}.min`)
    if (min !== undefined) rule.min = min
    const max = optionalNumber(obj.max, `${p}.max`)
    if (max !== undefined) rule.max = max
    if (min !== undefined && max !== undefined && min > max) {
      throw new Error(`schema 校验失败：${p}.min 不能大于 max`)
    }
    return rule
  })
}

/**
 * 校验 defaultValue 与控件类型匹配。
 * - number/nullable-number → 数字
 * - tags → 标量数组
 * - switch → 标量
 * - 其他 → 标量或标量数组
 */
function validateDefaultValue(control: FieldControl, value: unknown, path: string): void {
  if (control === 'number' || control === 'nullable-number') {
    if (!isFiniteNumber(value)) {
      throw new Error(`schema 校验失败：${path} 必须为数字`)
    }
    return
  }
  if (control === 'tags') {
    if (!Array.isArray(value) || !value.every((v) => isScalar(v))) {
      throw new Error(`schema 校验失败：${path} 必须为标量数组`)
    }
    return
  }
  if (control === 'switch') {
    if (!isScalar(value)) {
      throw new Error(`schema 校验失败：${path} 必须为标量`)
    }
    return
  }
  const scalarOk = isScalar(value)
  const scalarArrayOk = Array.isArray(value) && value.every((v) => isScalar(v))
  if (!scalarOk && !scalarArrayOk) {
    throw new Error(`schema 校验失败：${path} 必须为标量或标量数组`)
  }
}

/** 解析表单字段数组 */
function parseFields(raw: unknown, path: string): FormField[] {
  const seenProps = new Set<string>()
  return requireArrayWithLimit(raw, path, MAX_COLLECTION_SIZE).map((item, i) => {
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
        'events',
        'optionsSource',
        'visibleWhen',
        'disabledWhen',
        'requiredWhen',
        'compute',
        'span',
        'titleKey',
        'labelKey',
        'placeholderKey',
        'messagesKey',
      ],
      p,
    )
    const control = expectEnum(obj.control, FIELD_CONTROLS, `${p}.control`)
    const prop = requireNonEmptyString(obj.prop, `${p}.prop`)
    assertUnique(seenProps, prop, `${p}.prop`, '字段名')
    const field: FormField = {
      prop,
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
      validateDefaultValue(control, obj.defaultValue, `${p}.defaultValue`)
      field.defaultValue = obj.defaultValue
    }
    if (obj.options !== undefined && obj.options !== null) field.options = parseOptions(obj.options, `${p}.options`)
    if (obj.rules !== undefined && obj.rules !== null) field.rules = parseRules(obj.rules, `${p}.rules`)
    const min = optionalNumber(obj.min, `${p}.min`)
    if (min !== undefined) field.min = min
    const max = optionalNumber(obj.max, `${p}.max`)
    if (max !== undefined) field.max = max
    if (min !== undefined && max !== undefined && min > max) {
      throw new Error(`schema 校验失败：${p}.min 不能大于 max`)
    }
    if (obj.activeValue !== undefined && obj.activeValue !== null) {
      expectScalar(obj.activeValue, `${p}.activeValue`, false)
      field.activeValue = obj.activeValue as string | number | boolean
    }
    if (obj.inactiveValue !== undefined && obj.inactiveValue !== null) {
      expectScalar(obj.inactiveValue, `${p}.inactiveValue`, false)
      field.inactiveValue = obj.inactiveValue as string | number | boolean
    }
    if (obj.events !== undefined && obj.events !== null) field.events = parseEvents(obj.events, `${p}.events`)
    if (obj.optionsSource !== undefined && obj.optionsSource !== null) {
      field.optionsSource = parseOptionsSource(obj.optionsSource, `${p}.optionsSource`)
    }
    for (const exprKey of ['visibleWhen', 'disabledWhen', 'requiredWhen', 'compute'] as const) {
      if (obj[exprKey] !== undefined && obj[exprKey] !== null) {
        field[exprKey] = validateExpressionAst(obj[exprKey], `${p}.${exprKey}`)
      }
    }
    const span = optionalSpan(obj.span, `${p}.span`)
    if (span !== undefined) field.span = span
    for (const keyField of ['titleKey', 'labelKey', 'placeholderKey', 'messagesKey'] as const) {
      const key = optionalI18nKey(obj[keyField], `${p}.${keyField}`)
      if (key !== undefined) field[keyField] = key
    }
    return field
  })
}

/** 解析表格列数组 */
function parseColumns(raw: unknown, path: string): TableColumn[] {
  const seenProps = new Set<string>()
  return requireArrayWithLimit(raw, path, MAX_COLLECTION_SIZE).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['prop', 'label', 'width', 'minWidth', 'fixed', 'showOverflowTooltip', 'format', 'unit', 'slot'], p)
    const prop = requireNonEmptyString(obj.prop, `${p}.prop`)
    assertUnique(seenProps, prop, `${p}.prop`, '列字段名')
    const col: TableColumn = {
      prop,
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
  const seenProps = new Set<string>()
  return requireArrayWithLimit(raw, path, MAX_COLLECTION_SIZE).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['prop', 'label', 'control', 'placeholder', 'options', 'width'], p)
    const prop = requireNonEmptyString(obj.prop, `${p}.prop`)
    assertUnique(seenProps, prop, `${p}.prop`, '搜索字段名')
    const field: SearchField = {
      prop,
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
  const seenKeys = new Set<string>()
  return requireArrayWithLimit(raw, path, MAX_COLLECTION_SIZE).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['key', 'label', 'type', 'permission', 'visibleWhen', 'items', 'labelOn', 'labelOff', 'action'], p)
    const key = requireNonEmptyString(obj.key, `${p}.key`)
    assertUnique(seenKeys, key, `${p}.key`, '动作标识')
    const action: RowAction = {
      key,
      label: requireNonEmptyString(obj.label, `${p}.label`),
    }
    const type = optionalEnum(obj.type, BUTTON_TYPES, `${p}.type`)
    if (type !== undefined) action.type = type
    const permission = optionalString(obj.permission, `${p}.permission`)
    if (permission !== undefined) action.permission = permission
    const visibleWhen = optionalEnum(obj.visibleWhen, ROW_VISIBLE_WHEN, `${p}.visibleWhen`)
    if (visibleWhen !== undefined) action.visibleWhen = visibleWhen
    if (obj.items !== undefined && obj.items !== null) {
      const seenSubKeys = new Set<string>()
      action.items = requireArray(obj.items, `${p}.items`).map((sub, j) => {
        const sp = `${p}.items[${j}]`
        const subObj = expectObject(sub, sp)
        allowKeys(subObj, ['key', 'label', 'divided'], sp)
        const subKey = requireNonEmptyString(subObj.key, `${sp}.key`)
        assertUnique(seenSubKeys, subKey, `${sp}.key`, '子动作标识')
        const subItem: RowActionItem = {
          key: subKey,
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
    if (obj.action !== undefined && obj.action !== null) action.action = parseAction(obj.action, `${p}.action`)
    return action
  })
}

/** 解析工具栏按钮数组 */
function parseToolbar(raw: unknown, path: string): ToolbarAction[] {
  const seenKeys = new Set<string>()
  return requireArrayWithLimit(raw, path, MAX_COLLECTION_SIZE).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['key', 'label', 'type', 'permission', 'icon', 'action'], p)
    const key = requireNonEmptyString(obj.key, `${p}.key`)
    assertUnique(seenKeys, key, `${p}.key`, '按钮标识')
    const btn: ToolbarAction = {
      key,
      label: requireNonEmptyString(obj.label, `${p}.label`),
    }
    const type = optionalEnum(obj.type, BUTTON_TYPES, `${p}.type`)
    if (type !== undefined) btn.type = type
    const permission = optionalString(obj.permission, `${p}.permission`)
    if (permission !== undefined) btn.permission = permission
    const icon = optionalString(obj.icon, `${p}.icon`)
    if (icon !== undefined) btn.icon = icon
    if (obj.action !== undefined && obj.action !== null) btn.action = parseAction(obj.action, `${p}.action`)
    return btn
  })
}

/** 解析状态映射数组 */
function parseStatusMap(raw: unknown, path: string): StatusMapEntry[] {
  const seenValues = new Set<string>()
  return requireArray(raw, path).map((item, i) => {
    const p = `${path}[${i}]`
    const obj = expectObject(item, p)
    allowKeys(obj, ['value', 'label', 'type'], p)
    if (!('value' in obj)) {
      throw new Error(`schema 校验失败：${p}.value 缺失`)
    }
    const scalar = expectScalar(obj.value, `${p}.value`, false)
    assertUnique(seenValues, scalar, `${p}.value`, '状态值')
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
  allowKeys(root, ['key', 'title', 'titleKey', 'layout', 'form'], '$')
  const result: FormSchemaJson = { form: parseFields(root.form, 'form') }
  const key = optionalString(root.key, 'key')
  if (key !== undefined) result.key = key
  const title = optionalString(root.title, 'title')
  if (title !== undefined) result.title = title
  const titleKey = optionalI18nKey(root.titleKey, 'titleKey')
  if (titleKey !== undefined) result.titleKey = titleKey
  if (root.layout !== undefined && root.layout !== null) result.layout = parseLayout(root.layout, 'layout')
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
      'titleKey',
      'layout',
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
  const formCode = optionalString(root.formCode, 'formCode')
  const keyRaw = optionalString(root.key, 'key')
  const titleRaw = optionalString(root.title, 'title')
  const result: RenderableSchema = {
    key: keyRaw ?? 'lowcode-page',
    title: titleRaw ?? '',
    columns: parseColumns(root.columns, 'columns'),
    form: parseFields(root.form, 'form'),
    api: {},
  }
  if (formCode !== undefined) result.formCode = formCode
  const titleKey = optionalI18nKey(root.titleKey, 'titleKey')
  if (titleKey !== undefined) result.titleKey = titleKey
  if (root.layout !== undefined && root.layout !== null) result.layout = parseLayout(root.layout, 'layout')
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

/** 数据源禁止命中的敏感前缀（与后端 SchemaJsonValidator 保持一致） */
const FORBIDDEN_DATASOURCE_PREFIXES = [
  '/internal/',
  '/auth/',
  '/actuator/',
  '/admin-api/v1/lowcode/',
  '/admin-api/v1/system/',
] as const

/** 对地址做至多 3 次解码探测，解码失败返回原值 */
function decodeProbe(url: string): string {
  let probe = url
  for (let i = 0; i < 3; i += 1) {
    try {
      const next = decodeURIComponent(probe)
      if (next === probe) break
      probe = next
    } catch {
      break
    }
  }
  return probe
}

/** 校验 URL 占位符仅允许 {id} 或 {<idField>} */
function assertAllowedPlaceholders(url: string, idField: string, path: string): void {
  const allowed = new Set(['id', idField])
  let stripped = url
  const placeholderPattern = /\{([^{}]*)\}/g
  let match: RegExpExecArray | null
  while ((match = placeholderPattern.exec(url)) !== null) {
    if (!allowed.has(match[1])) {
      throw new Error(`schema 校验失败：${path} 存在不支持的占位符：${match[0]}`)
    }
    stripped = stripped.replace(match[0], '')
  }
  if (stripped.includes('{') || stripped.includes('}')) {
    throw new Error(`schema 校验失败：${path} 存在非法占位符`)
  }
}

/** 校验数据源地址为同源安全路径（与后端 SchemaJsonValidator 保持一致） */
function assertSafeDataSourceUrl(url: string, path: string, idField: string): void {
  if (!isSafeLowcodeUrl(url)) {
    throw new Error(`schema 校验失败：${path} 数据源地址不合法`)
  }
  if (!url.startsWith('/api/') && !url.startsWith('/admin-api/')) {
    throw new Error(`schema 校验失败：${path} 数据源地址必须使用 /api/ 或 /admin-api/ 同源路径`)
  }
  const candidates = [url.toLowerCase(), decodeProbe(url).toLowerCase()]
  for (const text of candidates) {
    if (FORBIDDEN_DATASOURCE_PREFIXES.some((prefix) => text.startsWith(prefix))) {
      throw new Error(`schema 校验失败：${path} 数据源地址命中禁止前缀`)
    }
  }
  assertAllowedPlaceholders(url, idField, path)
}

/** 解析页面运行期数据源配置 */
function parseDataSource(raw: unknown, path: string): PageDataSource {
  const obj = expectObject(raw, path)
  allowKeys(
    obj,
    ['code', 'baseUrl', 'operations', 'idField', 'pageParam', 'sizeParam', 'resultPath', 'totalPath', 'paramMap'],
    path,
  )
  const hasCode = obj.code !== undefined && obj.code !== null
  const hasBase = obj.baseUrl !== undefined && obj.baseUrl !== null
  const dataSource: PageDataSource = {}
  if (hasCode) {
    const code = requireNonEmptyString(obj.code, `${path}.code`)
    if (!DATA_SOURCE_CODE_PATTERN.test(code)) {
      throw new Error(`schema 校验失败：${path}.code 数据源编码格式不合法：${code}`)
    }
    dataSource.code = code
  } else if (!hasBase) {
    requireNonEmptyString(obj.baseUrl, `${path}.baseUrl`)
  }
  if (hasBase) {
    dataSource.baseUrl = requireNonEmptyString(obj.baseUrl, `${path}.baseUrl`)
  }
  for (const key of ['idField', 'pageParam', 'sizeParam'] as const) {
    if (obj[key] !== undefined) {
      const value = requireNonEmptyString(obj[key], `${path}.${key}`)
      if (!DATA_SOURCE_PARAM_NAME.test(value)) {
        throw new Error(`schema 校验失败：${path}.${key} 必须为合法参数名`)
      }
      dataSource[key] = value
    }
  }
  for (const key of ['resultPath', 'totalPath'] as const) {
    if (obj[key] !== undefined && obj[key] !== null) {
      const value = optionalString(obj[key], `${path}.${key}`)
      if (value === undefined || !DATA_SOURCE_PATH_PATTERN.test(value)) {
        throw new Error(`schema 校验失败：${path}.${key} 必须为合法点分路径`)
      }
      dataSource[key] = value
    }
  }
  if (obj.paramMap !== undefined && obj.paramMap !== null) {
    const mapObj = expectObject(obj.paramMap, `${path}.paramMap`)
    const entries = Object.entries(mapObj)
    if (entries.length > MAX_PARAM_MAP_ENTRIES) {
      throw new Error(`schema 校验失败：${path}.paramMap 映射数量不能超过 ${MAX_PARAM_MAP_ENTRIES}`)
    }
    const paramMap: Record<string, string> = {}
    for (const [field, target] of entries) {
      if (!DATA_SOURCE_PARAM_NAME.test(field)) {
        throw new Error(`schema 校验失败：${path}.paramMap.${field} 字段名不合法`)
      }
      if (typeof target !== 'string' || !DATA_SOURCE_PARAM_NAME.test(target)) {
        throw new Error(`schema 校验失败：${path}.paramMap.${field} 目标参数名不合法`)
      }
      paramMap[field] = target
    }
    dataSource.paramMap = paramMap
  }
  const idField = dataSource.idField ?? 'id'
  if (dataSource.baseUrl !== undefined) {
    assertSafeDataSourceUrl(dataSource.baseUrl, `${path}.baseUrl`, idField)
  }
  if (obj.operations !== undefined) {
    const operationsRaw = expectObject(obj.operations, `${path}.operations`)
    const allowedOperations = ['list', 'page', 'create', 'update', 'remove', 'toggleStatus'] as const
    const customOperationPattern = /^custom:[A-Za-z_][A-Za-z0-9_]*$/
    const operations: NonNullable<PageDataSource['operations']> = {}
    const operationNames = Object.keys(operationsRaw)
    for (const op of operationNames) {
      if (!(allowedOperations as readonly string[]).includes(op) && !customOperationPattern.test(op)) {
        throw new Error(`schema 校验失败：${path}.operations 存在不允许的键「${op}」`)
      }
      const opPath = `${path}.operations.${op}`
      const opObj = expectObject(operationsRaw[op], opPath)
      allowKeys(opObj, ['url', 'method', 'permission'], opPath)
      const url = requireNonEmptyString(opObj.url, `${opPath}.url`)
      assertSafeDataSourceUrl(url, `${opPath}.url`, idField)
      const method = requireNonEmptyString(opObj.method, `${opPath}.method`)
      const allowedMethods: Record<string, string[]> = {
        list: ['GET'],
        page: ['GET'],
        create: ['POST'],
        update: ['PUT', 'PATCH'],
        remove: ['DELETE'],
        toggleStatus: ['POST', 'PUT'],
      }
      const methods = customOperationPattern.test(op) ? ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] : allowedMethods[op]
      if (!methods.includes(method)) {
        throw new Error(`schema 校验失败：${opPath}.method 操作 ${op} 不支持方法: ${method}`)
      }
      const permission = optionalString(opObj.permission, `${opPath}.permission`)
      operations[op as keyof NonNullable<PageDataSource['operations']>] = {
        url,
        method: method as DataSourceOperation['method'],
        ...(permission !== undefined ? { permission } : {}),
      }
    }
    dataSource.operations = operations
  }
  return dataSource
}
