/**
 * 全局类型定义
 * ------------------------------------------------------------------
 * 包含后端请求/响应 DTO，以及前端适配与聚合展示模型。
 * 字段口径以各类型局部说明和转换实现为准，不能假定所有类型与后端 JSON 完全同构。
 *
 * 字段口径已与后端（apex-scaffold）逐项核对：
 * - 统一响应 Result{code,msg,data,traceId}，成功 code=0
 * - 分页响应 PageResponse{list,total,pageNum,pageSize,pages,hasNext}
 * - 后台用户字段为 nickname（非 nickName）、无 username
 * - 部门字段为 name/orderNum（非 deptName/sort）
 * - 菜单 status: 0=停用 1=正常；visible: 0=隐藏 1=显示
 */

/** 图形验证码（GET /api/v1/auth/captcha，image 不含 data: 前缀） */
export interface CaptchaVO {
  captchaId: string
  image: string
}

/** 登录响应（POST /auth/v1/login，认证中心裸结构；MFA 挑战时不含正式令牌） */
export interface LoginResult {
  /** 正式登录时的访问令牌；MFA 挑战响应实际不返回该字段，调用方须先检查 mfaRequired */
  accessToken: string
  /** 已废弃：刷新令牌仅经 HttpOnly Cookie 下发，响应体不再返回，前端不读取不存储 */
  refreshToken?: string
  tokenType?: string
  /** 访问令牌有效期，单位秒 */
  expiresIn?: number
  /** 当前租户 ID（认证中心登录链路返回；单体登录暂不返回） */
  tenantId?: string
  /** 认证中心用户 ID（auth_user.id，正常登录与 MFA 挑战均可返回，非主应用账户 ID） */
  userId?: number
  username?: string
  /** MFA 挑战模式标记：true 表示未签发正式令牌，须携 challengeToken 完成二步验证 */
  mfaRequired?: boolean
  /** MFA 挑战凭据（短 TTL，仅 mfaRequired=true 时返回） */
  challengeToken?: string
  openId?: string
  unionId?: string
  isNewUser?: boolean
  /** 登录后分流动作：AUTHENTICATED / REGISTER_REQUIRED / PHONE_BIND_REQUIRED */
  nextAction?: string
  authTicket?: string
  authTicketExpiresIn?: number
  userInfo?: LoginUserInfo
}

/** 登录响应内嵌用户信息 */
export interface LoginUserInfo {
  nickName?: string
  avatarUrl?: string
  gender?: number
  phone?: string
  birthday?: string
}

/**
 * 当前登录用户身份（GET /api/v1/user/info → UserDTO）
 * 由前端 store 合并：UserDTO 基础字段 + 角色码 + 权限码
 */
export interface UserIdentity {
  id: number
  openId?: string
  unionId?: string
  nickName?: string
  avatarUrl?: string
  gender?: number
  birthday?: string
  phone?: string
  status?: number
  lastLoginTime?: string
  createTime?: string
  /** 兼容旧字段（部分页面仍引用） */
  username?: string
  nickname?: string
  /** 由 GET /api/v1/auth/roles/my 合并 */
  roles?: string[]
  /** 由 GET /api/v1/auth/permissions/my 合并 */
  permissions?: string[]
  /** 当前租户 ID（登录响应返回 tenantId 时合并，仅作展示/透传，租户作用域由后端令牌决定） */
  tenantId?: string
}

/** 后台用户列表项（AdminUserSummaryResponse，id 序列化为字符串） */
export interface AdminUser {
  id: string
  nickname: string
  avatarUrl?: string
  gender?: number
  phone?: string
  status?: number
  onboardingStatus?: string
  activityStatus?: string
  lastLoginTime?: string
  createdAt?: string
  roles?: AdminRole[]
}

/** 后台用户详情（AdminUserDetailResponse） */
export interface AdminUserDetail extends AdminUser {
  birthday?: string
  country?: string
  province?: string
  city?: string
  language?: string
  lastHeartbeatTime?: string
  updatedAt?: string
  profile?: Record<string, unknown>
  profileDetails?: Record<string, unknown>
}

/** 后台角色摘要（AdminRoleResponse） */
export interface AdminRole {
  id: string
  name: string
  code: string
}

/** 后台可分配角色（/admin-api/v1/staff-roles） */
export interface StaffRole {
  id: string
  name: string
  code: string
}

/** 菜单节点（/admin-api/v1/menus，树形） */
export interface MenuNode {
  id: number
  parentId: number
  menuName: string
  /** 0=目录 1=菜单 2=按钮 */
  menuType: number
  path?: string
  component?: string
  perms?: string
  icon?: string
  sort?: number
  /** 0=隐藏 1=显示 */
  visible?: number
  /** 0=停用 1=正常 */
  status: number
  createTime?: string
  children?: MenuNode[]
}

/** 部门节点（/admin-api/v1/depts，树形，字段为 name/orderNum） */
export interface DeptNode {
  id: number
  parentId: number
  name: string
  orderNum?: number
  leader?: string
  phone?: string
  email?: string
  status?: number
  children?: DeptNode[]
}

/** 字典类型/数据项的主键 ID；部分环境后端返回字符串形态，路径拼接前须经 api/system.ts#dictIdSegment 校验 */
export type DictId = string | number

/** 字典类型（/admin-api/v1/dict/types） */
export interface DictType {
  id: DictId
  dictName: string
  dictType: string
  remark?: string
  /** 0=停用 1=正常 */
  status: number
  createTime?: string
}

/** 字典数据项（/admin-api/v1/dict/data） */
export interface DictData {
  id: DictId
  dictType: string
  dictLabel: string
  dictValue: string
  dictSort?: number
  isDefault?: number
  remark?: string
  /** 0=停用 1=正常 */
  status: number
}

/** 系统参数（/admin-api/v1/configs） */
export interface SysConfig {
  id: number
  configName: string
  configKey: string
  configValue: string
  /** 0=系统内置 1=自定义 */
  configType?: number
  /** 0=停用 1=正常 */
  status: number
  remark?: string
  createTime?: string
}

/** 定时任务（/admin-api/v1/jobs） */
export interface SysJob {
  id: number
  jobName: string
  jobGroup?: string
  invokeTarget: string
  cronExpression: string
  misfirePolicy?: number
  concurrent?: number
  /** 0=停用 1=正常 */
  status: number
  remark?: string
  createTime?: string
}

/** 定时任务执行日志（/admin-api/v1/jobs/{id}/logs） */
export interface JobLog {
  id: number
  jobId?: number
  jobName?: string
  jobGroup?: string
  invokeTarget?: string
  jobMessage?: string
  /** 0=成功 1=失败 2=运行中 */
  status: number
  exceptionInfo?: string
  startTime?: string
  endTime?: string
  /** 执行耗时（毫秒） */
  duration?: number
}

/** 登录日志（/admin-api/v1/login-logs） */
export interface LoginLog {
  id: number
  username?: string
  ip?: string
  browser?: string
  os?: string
  /** 0=成功 1=失败 */
  status: number
  message?: string
  loginTime?: string
}

/** 审计日志（/admin-api/v1/audit-logs） */
export interface AuditLog {
  id: number
  operatorId?: number
  operatorName?: string
  operatorIp?: string
  module?: string
  operationType?: string
  description?: string
  method?: string
  requestUrl?: string
  requestParams?: string
  responseResult?: string
  /** 操作耗时（毫秒） */
  duration?: number
  status: 'SUCCESS' | 'FAILED' | string
  createTime?: string
}

/** 文档信息（/admin-api/v1/documents） */
export interface Document {
  id: string
  title: string
  docType: string
  category?: string
  content?: string
  fileUrl?: string
  fileSize?: number
  authorId?: string
  authorName?: string
  status: number
  tags?: string[]
  viewCount?: number
  downloadCount?: number
  createTime?: string
  updateTime?: string
}

/** 图表信息（/admin-api/v1/charts） */
export interface Chart {
  id: string
  chartName: string
  chartType: string
  category?: string
  description?: string
  dataSource?: string
  config?: Record<string, unknown>
  status: number
  creatorId?: string
  creatorName?: string
  viewCount?: number
  createTime?: string
  updateTime?: string
}

/** 图表数据（/admin-api/v1/charts/{id}/data） */
export interface ChartData {
  chartId: string
  chartType: string
  title?: string
  xAxis?: string[]
  series?: ChartSeries[]
  legend?: string[]
  tooltip?: Record<string, unknown>
  grid?: Record<string, unknown>
}

/** 图表数据系列 */
export interface ChartSeries {
  name: string
  type: string
  data: (number | string | null)[]
  itemStyle?: Record<string, unknown>
  lineStyle?: Record<string, unknown>
  areaStyle?: Record<string, unknown>
}

/** API 调用日志（/admin-api/v1/api-call-logs） */
export interface ApiCallLog {
  id: number
  serviceName?: string
  method?: string
  path?: string
  url?: string
  responseStatus?: string
  /** 请求执行耗时（毫秒） */
  executionTime?: number
  /** 0=成功 1=客户端错误 2=服务端错误 3=网络异常 */
  status: number
  errorMsg?: string
  traceId?: string
  requestId?: string
  callTime?: string
  createTime?: string
}

/** 在线用户（/admin-api/v1/online-users，分页） */
export interface OnlineUser {
  id?: string
  username?: string
  nickName?: string
  phone?: string
  lastLoginIp?: string
  lastHeartbeatTime?: string
}

/* ==========================================================================
 * 分域类型再导出（FE-034 W5）
 * --------------------------------------------------------------------------
 * 各域类型已拆到同目录独立文件，本文件保留**全量再导出**，
 * 使既有 `import type { X } from '@/types'` 全部继续有效（零破坏）。
 *
 * 新代码建议直接按域导入以缩小依赖面，例如：
 *   import type { TenantInfo } from '@/types/tenant'
 * 但既有代码无需改动，也不必为「统一风格」批量重写 import。
 * ========================================================================== */

export type * from './common'
export type * from './monitor'
export type * from './file'
export type * from './message'
export type * from './office-org'
export type * from './database'
export type * from './masking'
export type * from './tenant'
export type * from './mfa'
export type * from './operations'
export type * from './tenant-package'
export type * from './open-app'
export type * from './integration'
export type * from './notify'
export type * from './session'
export type * from './overview'
