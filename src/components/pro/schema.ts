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
import type { Expression } from './expression'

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

/** 动作类型（与后端 SchemaJsonValidator 白名单一致） */
export type ActionKind = 'api' | 'navigate' | 'openForm' | 'startWorkflow' | 'message'

/**
 * 声明式动作定义。
 *
 * 由动作执行器统一处理：权限校验、二次确认、loading、成功/失败提示。
 * 字段按动作类型取用：api→operation；navigate→path；openForm→formCode/mode；
 * startWorkflow→workflowCode；message→level/text。
 */
export interface ActionDef {
  /** 动作类型 */
  type: ActionKind
  /** 执行所需权限码（空则不校验） */
  permission?: string
  /** 二次确认文案（空则不确认） */
  confirm?: string
  /** 成功提示文案 */
  successMessage?: string
  /** api 动作对应的数据源操作名（如 remove/update/create/custom:xxx） */
  operation?: string
  /** navigate 动作的站内绝对路径（以 / 开头） */
  path?: string
  /** openForm 动作关联的表单编码 */
  formCode?: string
  /** openForm 动作模式 */
  mode?: 'create' | 'edit' | 'view'
  /** startWorkflow 动作的流程编码 */
  workflowCode?: string
  /** message 动作的提示级别 */
  level?: 'info' | 'success' | 'warning' | 'error'
  /** message 动作的提示文本 */
  text?: string
}

/** 字段事件配置（onChange/onBlur 触发动作数组） */
export interface FieldEvents {
  /** 值变更时触发 */
  onChange?: ActionDef[]
  /** 失焦时触发 */
  onBlur?: ActionDef[]
}

/**
 * 字段选项来源配置。
 *
 * - static：使用字段自身 `options`
 * - dict：按系统字典编码加载
 * - api：按 GET 同源接口加载（运行期校验 permission）
 */
export interface OptionsSource {
  /** 来源类型 */
  type: 'static' | 'dict' | 'api'
  /** 字典编码（type=dict 必填） */
  dictCode?: string
  /** 远程选项接口（type=api 必填，仅支持 GET） */
  api?: {
    /** 同源 GET 地址 */
    url: string
    /** 固定为 GET */
    method: 'GET'
    /** 所需权限码 */
    permission?: string
  }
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
  /** 字段事件（onChange/onBlur 动作编排） */
  events?: FieldEvents
  /** 字段选项来源（static/dict/api） */
  optionsSource?: OptionsSource
  /** 条件显隐表达式（求值为真时显示，缺省显示） */
  visibleWhen?: Expression
  /** 条件禁用表达式（求值为真时禁用） */
  disabledWhen?: Expression
  /** 条件必填表达式（求值为真时动态必填） */
  requiredWhen?: Expression
  /** 计算表达式（模型变化时求值并写回字段值） */
  compute?: Expression
  /** 栅格列宽（1..24，缺省按根 layout.columns 推导或 24） */
  span?: number
  /** 字段标题 i18n 键 */
  titleKey?: string
  /** 字段标签 i18n 键 */
  labelKey?: string
  /** 占位提示 i18n 键 */
  placeholderKey?: string
  /** 校验消息 i18n 键 */
  messagesKey?: string
}

/** 根级栅格布局配置 */
export interface SchemaLayout {
  /** 表单列数（1..4，缺省单列） */
  columns?: number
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
  /** 声明式动作配置（配置后由运行期动作执行器处理） */
  action?: ActionDef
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
  /** 声明式动作配置（配置后由运行期动作执行器处理） */
  action?: ActionDef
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
  /** 页面标题 i18n 键 */
  titleKey?: string
  /** 根级栅格布局 */
  layout?: SchemaLayout
  /** 是否分页（false 时走 list，true 时走 page） */
  paginated?: boolean
  /** 是否开启表格多选（首列 checkbox） */
  selectable?: boolean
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
  /** 同源相对地址（必须以 /api/ 或 /admin-api/ 开头，可含 {id} 或 {<idField>} 占位） */
  url: string
  /** HTTP 方法 */
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /**
   * 操作所需权限码（运行期发送请求前校验当前用户权限）。
   * 非 GET 操作必须配置，未配置时运行期拒绝执行。
   */
  permission?: string
}

/** 页面运行期数据源配置（对应后端页面 Schema 的 dataSource 白名单） */
export interface PageDataSource {
  /** 数据源注册表编码（与 baseUrl 二选一；配置后从注册表解析基础地址与操作） */
  code?: string
  /** 基础同源地址（未配置 code 时必填） */
  baseUrl?: string
  /** 主键字段名，缺省 id */
  idField?: string
  /** 分页页码参数名，缺省 page */
  pageParam?: string
  /** 分页大小参数名，缺省 size */
  sizeParam?: string
  /** 列表响应数据路径（点分路径，如 data.list） */
  resultPath?: string
  /** 列表响应总数路径（点分路径，如 data.total） */
  totalPath?: string
  /** 查询参数映射：表单字段名 -> 接口参数名 */
  paramMap?: Record<string, string>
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
  /** 页面标题 i18n 键 */
  titleKey?: string
  /** 根级栅格布局 */
  layout?: SchemaLayout
  /** 关联表单编码（页面 form 为空时运行期加载该表单字段） */
  formCode?: string
  /** 字段事件执行器（由 SchemaPage 注入，ProForm 在 change/blur 时调用） */
  runFieldEvent?: (
    field: FormField,
    eventName: 'onChange' | 'onBlur',
    model: Record<string, unknown>,
  ) => void | Promise<void>
  paginated?: boolean
  /** 是否开启表格多选（首列 checkbox） */
  selectable?: boolean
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
  /** 表单标题 i18n 键 */
  titleKey?: string
  /** 根级栅格布局 */
  layout?: SchemaLayout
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
  /** 声明式动作配置 */
  action?: ActionDef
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
  /** 页面标题 i18n 键 */
  titleKey?: string
  /** 根级栅格布局 */
  layout?: SchemaLayout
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

export { deserializeFormSchema, deserializePageSchema, isSafeLowcodeUrl } from './schemaParser'
export type { Expression, TranslateFn } from './expression'
export { evaluateExpression, resolveSchemaText, lookupTranslation } from './expression'
