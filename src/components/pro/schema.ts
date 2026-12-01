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
  | 'select'
  | 'switch'
  | 'date'
  | 'datetime'
  | 'tree-select'

/** 下拉选项 */
export interface FieldOption {
  /** 选项值 */
  value: string | number | boolean
  /** 展示文案 */
  label: string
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
  /** 校验规则 */
  rules?: FieldRule[]
  /** select/tree-select 的选项 */
  options?: FieldOption[]
  /** number 控件的取值范围 */
  min?: number
  max?: number
  /** switch 的取值映射 */
  activeValue?: string | number | boolean
  inactiveValue?: string | number | boolean
  /** 是否禁用（编辑时不可改主键等场景） */
  disabledOnEdit?: boolean
  /** 是否在表格中隐藏该字段（仅表单用） */
  formOnly?: boolean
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
  visibleWhen?: 'always' | 'status-on' | 'status-off'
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
  columns: TableColumn[]
  search?: SearchField[]
  form: FormField[]
  rowActions?: RowAction[]
  toolbar?: ToolbarAction[]
  statusMap?: StatusMapEntry[]
  statusProp?: string
  statusOnValue?: string | number | boolean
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
  errorMessages?: { load?: string; create?: string; update?: string; remove?: string; toggle?: string }
  /**
   * deleteMessage 不纳入渲染契约：
   * 它由 useCrudPage 在具体行类型下调用。此处若声明为 `(row: unknown) => string`
   * 会因函数参数逆变而拒绝 `(row: SysConfig) => string` 这类合法页面 schema。
   */
}
