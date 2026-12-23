/**
 * 页面 schema 类型定义
 * ------------------------------------------------------------------
 * 标准列表页的声明式描述：列、搜索项、表单项、行操作、工具栏按钮。
 * 由 `useCrudPage`（状态与流程）+ `ProTable`/`ProForm`/`ProSearch`（渲染）消费。
 *
 * 设计约束：
 * - 只覆盖「标准 CRUD 列表页」；复杂交互（向导、多协议面板、图表大盘）继续手写。
 * - schema 必须可被 TypeScript 完整约束，不提供 `any` 逃生口。
 * - 自定义渲染通过具名 slot 暴露，不在 schema 里塞函数组件。
 */

/** 行数据的最小约束：必须可按字段名访问，且有主键 id */
export type RowRecord = { id: string | number } & Record<string, unknown>

/** 表单/搜索控件的类型 */
export type FieldControl =
  | 'input'
  | 'textarea'
  | 'number'
  | 'nullable-number'
  | 'select'
  | 'switch'
  | 'date'
  | 'datetime'
  | 'tree-select'
  | 'file-upload'
  | 'tags'
  | 'custom'

/** 下拉选项 */
export interface FieldOption {
  /** 选项值 */
  value: string | number | boolean
  /** 展示文案 */
  label: string
  /** 子选项（仅 tree-select 使用；select 忽略该字段） */
  children?: FieldOption[]
}

/** 校验规则（与 Element Plus FormRules 的常见子集对齐，避免直接依赖其内部类型） */
export interface FieldRule {
  /** 是否必填 */
  required?: boolean
  /** 校验失败提示 */
  message?: string
  /** 触发时机 */
  trigger?: 'blur' | 'change'
  /** 最小长度 */
  min?: number
  /** 最大长度 */
  max?: number
  /** 正则（以字符串给出，便于配置外置） */
  pattern?: string
  /**
   * 内置语义校验器名。
   *
   * 用「具名枚举」而非直接传函数：schema 需可外置为数据（后续 W6 由生成器产出），
   * 函数无法序列化。每新增一个校验器须同时在 `useCrudPage` 的 VALIDATORS 注册，
   * 未注册的名字会被忽略并输出告警（fail-loud，不静默放行）。
   *
   * 当前支持：
   * - `json`：值必须为合法 JSON 文本（空值不校验，由 required 负责）
   */
  validator?: 'json'
}

/** 单个表单字段 */
export interface FormField {
  /** 字段名（对应 DTO 属性） */
  prop: string
  /** 标签文案 */
  label: string
  /** 控件类型 */
  control: FieldControl
  /** 占位提示 */
  placeholder?: string
  /**
   * 新建表单时的初始值。
   *
   * 不声明时按控件类型回退：number→min??0、nullable-number→undefined、
   * switch→inactiveValue??false、select/tree-select→options[0]?.value??''。
   * 页面需要与「选项首项」不同的默认值时显式声明（如文档状态默认 1 正常、
   * 规则 enabled 默认 true）。
   */
  defaultValue?: unknown
  /** 校验规则 */
  rules?: FieldRule[]
  /** select/tree-select 的选项 */
  options?: FieldOption[]
  /** number 控件的取值范围 */
  min?: number
  max?: number
  /**
   * `file-upload` 控件的接受类型（透传给 `FileUpload` 组件的 accept）。
   * 仅 `control: 'file-upload'` 生效。
   */
  accept?: string
  /** switch 的取值映射 */
  activeValue?: string | number | boolean
  inactiveValue?: string | number | boolean
  /** 是否禁用（编辑时不可改主键等场景） */
  disabledOnEdit?: boolean
  /** 是否在表格中隐藏该字段（仅表单用） */
  formOnly?: boolean
  /**
   * tree-select 是否开启节点过滤。
   * 仅 `control: 'tree-select'` 生效；默认关闭（与既有 el-tree-select 页面行为一致）。
   */
  filterable?: boolean
  /**
   * 自定义控件的注册键。
   *
   * 与 `control` 的关系：`control` 取值为 `'custom'` 时本字段必填，
   * 渲染器按此键在 `CUSTOM_FIELDS` 注册表中查找对应组件。
   * 用于渲染器内置控件表达不了的交互（如配额子表单、富文本、级联选择），
   * 而无需给每个特化场景都在 `FieldControl` 上加枚举——
   * 后者会让核心类型随业务页数量线性膨胀。
   */
  customRender?: string
}

/** 表格列 */
export interface TableColumn {
  /** 字段名 */
  prop: string
  /** 列标题 */
  label: string
  /** 固定宽度 */
  width?: number
  /** 最小宽度 */
  minWidth?: number
  /** 是否固定列 */
  fixed?: 'left' | 'right'
  /** 内容溢出时省略并 tooltip */
  showOverflowTooltip?: boolean
  /**
   * 内置渲染格式：
   * - `status`：按 statusMap 渲染 el-tag
   * - `datetime`：格式化时间
   * - `default`：原值直出
   */
  format?: 'default' | 'status' | 'datetime'
  /**
   * 数值单位后缀（如 `ms`、`MB`）。
   *
   * 值为 null/undefined 时渲染 `-`，否则渲染 `值+单位`。
   * 用于「耗时 123ms」这类展示，避免每页为一个后缀写 slot。
   * 仅 `format: 'default'` 时生效。
   */
  unit?: string
  /** 自定义 slot 名（在页面模板中以同名 slot 提供） */
  slot?: string
}

/** 状态映射（用于 format: 'status'） */
export interface StatusMapEntry {
  /** 匹配值 */
  value: string | number | boolean
  /** 展示文案 */
  label: string
  /** el-tag 类型 */
  type?: 'success' | 'info' | 'warning' | 'danger' | 'primary'
}

/** 搜索项 */
export interface SearchField {
  /** 字段名 */
  prop: string
  /** 标签 */
  label: string
  /** 控件 */
  control: Extract<FieldControl, 'input' | 'select' | 'date' | 'datetime'>
  /** 占位提示 */
  placeholder?: string
  /** 选项（select 用） */
  options?: FieldOption[]
  /** 宽度（px） */
  width?: number
}

/** 下拉菜单中的子动作 */
export interface RowActionItem {
  /** 动作标识（在 handlers 中对应实现） */
  key: string
  /** 菜单项文案 */
  label: string
  /** 是否显示分隔线 */
  divided?: boolean
  /**
   * 显示条件：由页面提供纯函数，按行数据判定是否列出该项。
   * 典型用途：租户生命周期动作随 status 变化（enable/freeze/...）。
   */
  visibleWhen?: (row: Record<string, unknown>) => boolean
}

/** 行操作按钮 */
export interface RowAction {
  /** 动作标识（在 handlers 中对应实现） */
  key: string
  /** 按钮文案 */
  label: string
  /** 按钮类型 */
  type?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
  /** 权限码（与 v-permission 同语义；空则不校验） */
  permission?: string
  /**
   * 显示条件：
   * - `always`：总是显示
   * - `status-on`：行 status === onValue 时显示
   * - `status-off`：行 status !== onValue 时显示
   */
  /**
   * 显示条件：
   * - `'always'`：总是显示
   * - `'status-on'`：行 status === onValue 时显示
   * - `'status-off'`：行 status !== onValue 时显示
   * - 纯函数：按行数据任意判定（如「仅当 fileUrl 存在时显示下载」）
   *
   * 纯函数的入参是行数据，返回 true 显示。用于固定枚举覆盖不到的条件，
   * 避免为每类条件都在核心类型上加枚举值。
   */
  visibleWhen?: 'always' | 'status-on' | 'status-off' | ((row: Record<string, unknown>) => boolean)
  /**
   * 下拉菜单形态：设置后渲染为 el-dropdown，菜单项来自 items。
   * 与 `label` 配合：label 为触发按钮文字。
   */
  items?: RowActionItem[]
  /**
   * 行状态为「开启」时的按钮文案（缺省回退 `label`）。
   * 与 {@link labelOff} 配合实现按行切换「启用 / 停用」措辞。
   */
  labelOn?: string
  /** 行状态为「关闭」时的按钮文案（缺省回退 `label`）。 */
  labelOff?: string
}

/** 工具栏按钮 */
export interface ToolbarAction {
  /** 动作标识 */
  key: string
  /** 文案 */
  label: string
  /** 类型 */
  type?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
  /** 权限码 */
  permission?: string
  /** 图标名（Element Plus 图标组件的全局注册名） */
  icon?: string
}

/**
 * 页面 API 适配器
 * ------------------------------------------------------------------
 * 用方法签名（非属性函数）声明，使参数位置按双变处理：
 * 调用方可用具体类型（如 SysConfig / ConfigForm），
 * 渲染器可用宽松类型（Record<string, unknown>）接收，二者互不排斥。
 */
export interface PageApi<T, P> {
  /** 列表：返回数组（非分页） */
  list?(): Promise<T[]>
  /** 分页列表 */
  page?(params: Record<string, unknown>): Promise<{ list: T[]; total: number }>
  /** 创建 */
  create?(payload: P): Promise<unknown>
  /** 更新 */
  update?(id: string | number, payload: P): Promise<unknown>
  /** 删除 */
  remove?(id: string | number): Promise<unknown>
  /** 状态切换（启停） */
  toggleStatus?(id: string | number, enabled: boolean): Promise<unknown>
}

/** 完整页面 schema */
export interface PageSchema<T, P> {
  /** 页面唯一标识（用于表格配置持久化、草稿键） */
  key: string
  /** 页面标题（用于「新增/编辑 + 标题」弹窗名） */
  title: string
  /** 是否分页（false 时走 list，true 时走 page） */
  paginated?: boolean
  /**
   * 首屏每页条数。
   *
   * 缺省为 `DEFAULT_PAGE_SIZE`(20)。各接口既有默认值不一致
   * （`iot/device-rule` 为 10、`monitor/loginlog` 为 20），
   * 迁移时必须按原值声明，否则首屏条数变化属可观测的行为退化。
   */
  defaultPageSize?: number
  /** 表格列 */
  columns: TableColumn[]
  /** 搜索项（空数组则不渲染搜索区） */
  search?: SearchField[]
  /** 表单字段 */
  form: FormField[]
  /** 行操作 */
  rowActions?: RowAction[]
  /** 工具栏按钮（新增/刷新等） */
  toolbar?: ToolbarAction[]
  /** 状态映射 */
  statusMap?: StatusMapEntry[]
  /** 状态字段名（默认 'status'） */
  statusProp?: string
  /** 启停时「开」的取值（默认 1） */
  statusOnValue?: string | number | boolean
  /** 主键字段名（缺省 'id'）；运行期由 useCrudPage 读取行主键使用 */
  idField?: string
  /** API 适配器 */
  api: PageApi<T, P>
  /** 成功提示文案覆盖 */
  messages?: {
    create?: string
    update?: string
    remove?: string
    toggle?: string
  }
  /** 删除确认文案 */
  deleteMessage?: (row: T) => string
  /**
   * 编辑前拉取详情回填（列表 DTO 可能缺 content 等字段的页面用）。
   * @param id 行主键
   * @returns 详情对象；返回 undefined/null 时回退用列表行回填
   */
  loadDetail?: (id: string | number) => Promise<Partial<T> | T | null | undefined>
  /**
   * 分页参数改名钩子。
   * 渲染器内部固定使用 pageNum/pageSize；若后端要求 page/size，
   * 在此映射，避免每个页面重复适配。
   */
  mapPageParams?: (base: Record<string, unknown>) => Record<string, unknown>
  /** 各操作的错误提示上下文（透传给 showError 的第二个参数） */
  errorMessages?: {
    load?: string
    create?: string
    update?: string
    remove?: string
    toggle?: string
  }
}

/** 数据源操作定义（仅纯数据，无函数） */
export interface DataSourceOperation {
  /** 同源相对地址（必须以 /api/ 或 /admin-api/ 开头，可含 {id} 占位） */
  url: string
  /** HTTP 方法 */
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
}

/** 页面运行期数据源配置（对应后端页面 Schema 的 dataSource 白名单） */
export interface PageDataSource {
  /** 基础同源地址 */
  baseUrl: string
  /** 主键字段名，缺省 id */
  idField?: string
  /** 分页页码参数名，缺省 page */
  pageParam?: string
  /** 分页大小参数名，缺省 size */
  sizeParam?: string
  /** 操作配置 */
  operations?: Partial<Record<'list' | 'page' | 'create' | 'update' | 'remove' | 'toggleStatus', DataSourceOperation>>
}

/** 行操作处理函数集合 */
export type RowActionHandlers<T> = Record<string, (row: T) => void | Promise<void>>

/** 工具栏动作处理函数集合 */
export type ToolbarHandlers = Record<string, () => void | Promise<void>>
/**
 * 渲染视图类型
 * ------------------------------------------------------------------
 * ProPage / ProTable / ProForm 内部统一以本类型工作：
 * 行与载荷按 `Record<string, unknown>` 访问，避免「具体行类型无索引签名」
 * 与「渲染器需要动态取值」之间的类型冲突。
 *
 * 页面侧传入具体 schema 后，由 ProPage 做一次显式断言转换
 * （见 ProPage.vue 的 `asRenderable`），保证调用方仍享有强类型 schema 校验，
 * 而渲染器内部无需承担泛型复杂度。
 */
export interface RenderableSchema {
  key: string
  title: string
  paginated?: boolean
  /** 首屏每页条数（缺省 DEFAULT_PAGE_SIZE） */
  defaultPageSize?: number
  columns: TableColumn[]
  search?: SearchField[]
  form: FormField[]
  rowActions?: RowAction[]
  toolbar?: ToolbarAction[]
  statusMap?: StatusMapEntry[]
  statusProp?: string
  statusOnValue?: string | number | boolean
  /** 运行期数据源配置（由 SchemaPage 转换为 api 适配器） */
  dataSource?: PageDataSource
  /** 主键字段名（来自 dataSource.idField，缺省 'id'） */
  idField?: string
  api: {
    list?(): Promise<unknown[]>
    page?(params: Record<string, unknown>): Promise<{ list: unknown[]; total: number }>
    create?(payload: Record<string, unknown>): Promise<unknown>
    update?(id: string | number, payload: Record<string, unknown>): Promise<unknown>
    remove?(id: string | number): Promise<unknown>
    toggleStatus?(id: string | number, enabled: boolean): Promise<unknown>
  }
  messages?: { create?: string; update?: string; remove?: string; toggle?: string }
  mapPageParams?: (base: Record<string, unknown>) => Record<string, unknown>
  loadDetail?: (id: string | number) => Promise<Record<string, unknown> | null | undefined>
  errorMessages?: { load?: string; create?: string; update?: string; remove?: string; toggle?: string }
  /**
   * deleteMessage 不纳入渲染契约：
   * 它由 useCrudPage 在具体行类型下调用。此处若声明为 `(row: unknown) => string`
   * 会因函数参数逆变而拒绝 `(row: SysConfig) => string` 这类合法页面 schema。
   */
}

/**
 * 表单 schema 的 JSON 数据契约
 * ------------------------------------------------------------------
 * 对应后端低代码 `FormSchemaDTO.schemaJson` 的白名单结构：
 * 只允许纯数据字段，无函数、无 api。
 */
export interface FormSchemaJson {
  /** 可选标识 */
  key?: string
  /** 表单标题 */
  title?: string
  /** 表单字段 */
  form: FormField[]
}

/**
 * 行操作子项的 JSON 数据契约（无函数字段）
 */
export interface RowActionItemJson {
  /** 动作标识 */
  key: string
  /** 文案 */
  label: string
  /** 是否显示分隔线 */
  divided?: boolean
}

/**
 * 行操作按钮的 JSON 数据契约
 * ------------------------------------------------------------------
 * 与渲染用 {@link RowAction} 的差异：`visibleWhen` 仅允许字符串枚举，
 * 不允许纯函数（JSON 无法表达函数）。
 */
export interface RowActionJson {
  /** 动作标识 */
  key: string
  /** 文案 */
  label: string
  /** 按钮类型 */
  type?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
  /** 权限码 */
  permission?: string
  /** 显示条件（仅字符串枚举） */
  visibleWhen?: 'always' | 'status-on' | 'status-off'
  /** 下拉菜单项 */
  items?: RowActionItemJson[]
  /** 行状态开启时文案 */
  labelOn?: string
  /** 行状态关闭时文案 */
  labelOff?: string
}

/**
 * 页面 schema 的 JSON 数据契约
 * ------------------------------------------------------------------
 * 对应后端低代码 `PageSchemaDTO.schemaJson` 的白名单结构：
 * 纯数据契约，不含 api / loadDetail / mapPageParams / deleteMessage 等函数字段。
 * `formCode` 为关联表单编码（后端校验允许，渲染期忽略）。
 */
export interface PageSchemaJson {
  /** 关联表单编码（渲染忽略） */
  formCode?: string
  /** 可选标识 */
  key?: string
  /** 页面标题 */
  title?: string
  /** 是否分页 */
  paginated?: boolean
  /** 每页条数（正整数） */
  defaultPageSize?: number
  /** 表格列 */
  columns: TableColumn[]
  /** 搜索项 */
  search?: SearchField[]
  /** 表单字段 */
  form: FormField[]
  /** 行操作 */
  rowActions?: RowActionJson[]
  /** 工具栏 */
  toolbar?: ToolbarAction[]
  /** 状态映射 */
  statusMap?: StatusMapEntry[]
  /** 状态字段名 */
  statusProp?: string
  /** 状态开启值（字符串/数字/布尔/null） */
  statusOnValue?: string | number | boolean | null
  /** 成功提示文案 */
  messages?: { create?: string; update?: string; remove?: string; toggle?: string }
  /** 运行期数据源配置 */
  dataSource?: PageDataSource
}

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
