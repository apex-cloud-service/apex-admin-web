/**
 * 页面 schema 配置样例 A：租户目录（生命周期状态机 + 下拉行操作）
 * ------------------------------------------------------------------
 * 定位
 *   本文件是「模板化收敛」的参考实现，不是生产页面路由的一部分：
 *   - 不被 `src/router/dynamic.ts` 的 VIEW_REGISTRY 引用；
 *   - 不被任何 `src/views/**` 引用；
 *   - 只被 `src/components/pro/__tests__/schema-samples.spec.ts` 引用，作为渲染器契约夹具。
 *
 * 与真实页面的关系
 *   `src/views/system/tenant/index.vue`（434 行手写）是本样例的对照基准。该页具备
 *   「生命周期下拉动作随 status 变化」「配额编辑 null=不限」「乐观锁 version」，
 *   属于 FE-034 规格中「超出标准 CRUD」而被有意保留手写的页面。
 *   本样例证明：其中「列表 + 搜索 + 生命周期行操作 + 权限码」部分可由 schema 表达；
 *   无法表达的部分只有「配额子表单（null=不限）」一处，
 *   即模板化边界可量化，不是模糊判断。
 *
 * 数据契约（取自 src/types/index.ts:982、src/api/tenant.ts、src/views/system/tenant/index.vue:10）
 *   - 分页口径：pageNum / pageSize（必填），响应 list / total
 *   - 生命周期动作：**仅接受小写** disable/enable/freeze/unfreeze/deactivate/archive
 *   - 乐观锁：version（冲突由后端拒绝）
 *   - 权限码：真实页面只用 tenant:create / tenant:lifecycle / tenant:quota 三个，
 *     不存在 tenant:update / tenant:delete。样例严格沿用真实权限码，
 *     臆造权限码会导致按钮永远不显示（前端 fail-open 只在权限列表为空时放行）。
 */
import type { PageSchema, ToolbarAction } from '@/components/pro/schema'
import type { TenantAction, TenantActionPayload, TenantInfo } from '@/types'
import { PERMISSIONS } from '@/constants/permissions'
import { TENANT_STATUS_NAMES, TENANT_STATUS_TAG_TYPES } from '@/api/tenant'

/** 租户表单载荷（对应后端 TenantCreatePayload 的可编辑子集） */
export interface TenantSampleForm {
  tenantCode: string
  tenantName: string
  packageCode?: string
  /** 最大用户数（null = 不限） */
  maxUsers?: number | null
  /** 最大存储 MB（null = 不限） */
  maxStorageMb?: number | null
  remark?: string
}

/** 后端接受的全部生命周期动作（小写），与 `src/types/index.ts` 的 TenantAction 同源 */
export const TENANT_ACTIONS = [
  'disable',
  'enable',
  'freeze',
  'unfreeze',
  'deactivate',
  'archive',
] as const satisfies readonly TenantAction[]

/**
 * 生命周期动作推导：由当前状态决定「下一个可执行动作」，与后端状态机一致。
 *
 * 终态（DEACTIVATED / ARCHIVED）与未知状态一律返回空集合——fail-closed：
 * 宁可少显示按钮，也不把未知状态当作可操作状态。
 *
 * @param status 当前租户状态
 * @returns 可执行动作列表（顺序即菜单展示顺序）
 */
export function nextActionsOf(status: string): TenantAction[] {
  switch (status) {
    case 'ACTIVE':
      return ['disable', 'freeze', 'deactivate', 'archive']
    case 'DISABLED':
      return ['enable', 'archive']
    case 'FROZEN':
      return ['unfreeze', 'archive']
    case 'DEACTIVATED':
    case 'ARCHIVED':
    default:
      return []
  }
}

/**
 * 生命周期动作 → 请求载荷（对应后端 TenantActionRequest）。
 *
 * 参数类型收窄为 `TenantAction`，使非法动作在编译期即被拒绝，
 * 而不是等到后端 400。
 *
 * @param action 生命周期动作（小写枚举）
 * @param version 行数据携带的乐观锁版本
 * @returns 请求载荷
 */
export function actionPayloadOf(action: TenantAction, version?: number): TenantActionPayload {
  return { action, expectedVersion: version }
}

/** 状态 → statusMap 条目（由后端常量表派生，避免两处枚举漂移） */
const STATUS_MAP = Object.entries(TENANT_STATUS_NAMES).map(([value, label]) => ({
  value,
  label,
  type: TENANT_STATUS_TAG_TYPES[value] ?? ('info' as const),
}))

/** 生命周期下拉菜单项：6 个动作全覆盖，按行状态过滤由 visibleWhen 完成 */
const LIFECYCLE_ITEMS = [
  { key: 'enable', label: '启用' },
  { key: 'disable', label: '停用', divided: true },
  { key: 'freeze', label: '冻结' },
  { key: 'unfreeze', label: '解冻' },
  { key: 'deactivate', label: '停用账号（不可逆）', divided: true },
  { key: 'archive', label: '归档（不可逆）', divided: true },
]

/**
 * 工具栏按钮。
 *
 * `ProPage` 已按 `props.toolbar > schema.toolbar > 默认(新增+刷新)` 三级优先级消费，
 * 本样例按 `PageSchema.toolbar` 声明即可生效（W3-2 已修复该缺口）。
 */
export const tenantToolbar: ToolbarAction[] = [
  { key: 'create', label: '新建租户', type: 'primary', permission: PERMISSIONS.tenant.create, icon: 'Plus' },
  { key: 'refresh', label: '刷新', type: 'success', icon: 'Refresh' },
]

/**
 * 租户页 schema。
 *
 * 覆盖点（供测试断言）：
 * - `columns` 含 status 列（format: 'status'，由 statusMap 渲染 el-tag）
 * - `search` 含 tenantName / status 两项
 * - `form` 的 tenantCode 在编辑时禁用（disabledOnEdit）
 * - `rowActions` 含配额（tenant:quota）与生命周期下拉（tenant:lifecycle），均带真实权限码
 * - `mapPageParams` 保持 pageNum/pageSize（本接口原生口径，不做换算）
 */
export const tenantLifecycleSchema: PageSchema<TenantInfo, TenantSampleForm> = {
  key: 'sample-tenant-lifecycle',
  title: '租户',
  paginated: true,
  statusProp: 'status',
  // 本页状态不是布尔启停；statusOnValue 仅占位，不参与 status 列渲染
  statusOnValue: 'ACTIVE',
  statusMap: STATUS_MAP,
  columns: [
    { prop: 'tenantCode', label: '租户编码', minWidth: 150, showOverflowTooltip: true },
    { prop: 'tenantName', label: '租户名称', minWidth: 160, showOverflowTooltip: true },
    { prop: 'packageCode', label: '套餐', width: 140 },
    { prop: 'status', label: '状态', width: 110, format: 'status' },
    { prop: 'expireTime', label: '有效期至', width: 170, format: 'datetime' },
    { prop: 'createTime', label: '创建时间', width: 170, format: 'datetime' },
  ],
  search: [
    { prop: 'tenantName', label: '租户名称', control: 'input', placeholder: '按名称模糊查询', width: 200 },
    {
      prop: 'status',
      label: '状态',
      control: 'select',
      options: Object.entries(TENANT_STATUS_NAMES).map(([value, label]) => ({ value, label })),
      width: 160,
    },
  ],
  form: [
    {
      prop: 'tenantCode',
      label: '租户编码',
      control: 'input',
      placeholder: '1-64 位字母/数字/下划线/短横线',
      // 创建后不可变更（后端约束），编辑时禁用
      disabledOnEdit: true,
      rules: [
        { required: true, message: '请输入租户编码', trigger: 'blur' },
        { max: 64, message: '最长 64 字符', trigger: 'blur' },
        { pattern: '^[A-Za-z0-9_-]+$', message: '仅允许字母、数字、下划线与短横线', trigger: 'blur' },
      ],
    },
    {
      prop: 'tenantName',
      label: '租户名称',
      control: 'input',
      rules: [
        { required: true, message: '请输入租户名称', trigger: 'blur' },
        { max: 128, message: '最长 128 字符', trigger: 'blur' },
      ],
    },
    { prop: 'packageCode', label: '套餐编码', control: 'input', placeholder: '可选，须为已存在套餐' },
    {
      /**
       * 配额三态：空 = 不限（null）、有值 = 限额、不接受 0。
       *
       * 用 `nullable-number` 而非 `number`：后者空值会按 0 提交，
       * 而后端以 null 表示不限，0 与「不限」语义完全不同
       * （`docs/07-commercial/delivery/risk-register.md` 与 `AGENTS.md` §10 均登记过该口径）。
       */
      prop: 'maxUsers',
      label: '最大用户数',
      control: 'nullable-number',
      placeholder: '留空表示不限制',
    },
    {
      prop: 'maxStorageMb',
      label: '最大存储(MB)',
      control: 'nullable-number',
      placeholder: '留空表示不限制',
    },
    { prop: 'remark', label: '备注', control: 'textarea', rules: [{ max: 512, message: '最长 512 字符' }] },
  ],
  toolbar: tenantToolbar,
  rowActions: [
    { key: 'quota', label: '配额', type: 'primary', permission: PERMISSIONS.tenant.quota },
    {
      key: 'lifecycle',
      label: '生命周期',
      type: 'warning',
      permission: PERMISSIONS.tenant.lifecycle,
      items: LIFECYCLE_ITEMS,
    },
  ],
  api: {
    /**
     * 静默适配器：不在测试中发起真实请求——
     * 测试只断言 schema 结构与适配器签名，接口可用性由 E2E 打桩覆盖。
     */
    page: () => Promise.resolve({ list: [] as TenantInfo[], total: 0 }),
    create: () => Promise.resolve(),
    update: () => Promise.resolve(),
  },
  messages: {
    create: '租户创建成功',
    update: '租户更新成功',
  },
  /** 分页参数换算钩子：本接口原生 pageNum/pageSize，保持原样 */
  mapPageParams: (base) => ({ ...base }),
  errorMessages: {
    load: '加载租户列表失败',
    create: '租户创建失败',
    update: '租户更新失败',
  },
}
