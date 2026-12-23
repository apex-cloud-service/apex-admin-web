/**
 * 认证配置管理 API
 * ------------------------------------------------------------------
 * 提供 JWT 配置、OAuth2 客户端配置、权限码管理、会话管理、
 * 在线用户管理、安全策略配置、登录尝试记录等功能
 *
 * 后端接口（OAuth2 客户端与权限码的读/写前缀不同，注意区分）：
 * - GET/PUT /admin-api/v1/auth/config/jwt - JWT Token 配置
 * - OAuth2 客户端端点已随 system V92 退役（apex.features.system-oauth2-endpoints 默认 false）；
 *   保留的封装仅供临时恢复该开关的环境使用，新代码改用 /api/v1/open-apps
 * - GET /admin-api/v1/auth/config/permissions - 权限码列表（读，全量裸数组）
 * - POST /admin-api/v1/auth/config/permissions/sync - 权限码同步（从代码注解扫描）
 * - POST/DELETE /api/v1/auth/permissions（更新走 POST /update 子路径）- 权限码创建/更新/删除（写）
 * - GET /admin-api/v1/auth/config/sessions（强退用户：POST /admin-api/v1/users/{userId}/sessions/revoke）- 在线用户与会话管理
 * - GET/PUT /admin-api/v1/auth/config/session - 会话配置
 * - GET/PUT /admin-api/v1/auth/config/security - 安全策略配置
 * - GET /admin-api/v1/auth/config/login-logs - 登录尝试记录
 */
import { del, get, post, put } from '@/utils/request'
import type { PageQuery, PageResponse } from '@/types'

/**
 * JWT Token 配置
 */
export interface JwtConfig {
  secret: string
  accessTokenExpiration: number
  refreshTokenExpiration: number
  refreshWindowSeconds: number
  enableRefreshTokenRotation: boolean
  validateIssuer: boolean
  issuer?: string
  validateAudience: boolean
  audience?: string
}

/**
 * OAuth2 客户端配置
 */
export interface OAuth2ClientConfig {
  id?: string
  clientId: string
  clientName: string
  clientSecret?: string
  clientAuthenticationMethods: string[]
  authorizationGrantTypes: string[]
  redirectUris: string[]
  postLogoutRedirectUris?: string[]
  scopes: string[]
  requireProofKey?: boolean
  requireAuthorizationConsent?: boolean
  accessTokenTimeToLive?: number
  refreshTokenTimeToLive?: number
  authorizationCodeTimeToLive?: number
}

/**
 * 权限码定义
 */
export interface Permission {
  id?: number
  /** 权限码（如 system:user:create） */
  code: string
  /** 权限名称 */
  name: string
  /** 权限描述 */
  description?: string
  /** 所属模块 */
  module?: string
  /** 权限类型：1=菜单 2=按钮 3=接口（与 api/auth.ts SystemPermission 口径一致） */
  type: number
  /** 状态：0=停用 1=启用 */
  status: number
  createTime?: string
  updateTime?: string
}

/**
 * 权限与角色关联关系
 */
export interface PermissionRole {
  /** 权限 ID */
  permissionId: number
  /** 角色 ID */
  roleId: number
  /** 角色名称 */
  roleName: string
}

/**
 * 在线用户信息（认证配置页的会话列表口径）
 *
 * 命名说明（FE-034 W5）：本类型与 `types/index.ts` 的 `OnlineUser` **字段不同、
 * 端点也不同**，两者是独立契约，不是冗余：
 * - 本类型：`GET /admin-api/v1/auth/config/sessions`（认证配置页会话管理），
 *   `id`/`username` 必填，**无 `phone`**；
 * - `types` 的 `OnlineUser`：`GET /admin-api/v1/online-users`（监控在线用户页），
 *   全字段可选，含 `phone`。
 *
 * 原名与后者同名但形状不同，存在静默混用风险，故改为带端点语义的名字。
 */
export interface AuthConfigSessionUser {
  id: string
  username: string
  nickName?: string
  lastLoginIp?: string
  lastHeartbeatTime?: string
}

/**
 * 会话管理配置
 */
export interface SessionConfig {
  maxConcurrentSessions: number
  sessionTimeout: number
  preventLogin: boolean
  enableSessionFixationProtection: boolean
  enableRememberMe: boolean
  rememberMeDuration: number
  enableActivityTracking: boolean
  cleanupInterval: number
}

/**
 * 登录尝试记录
 */
export interface LoginAttempt {
  id: number
  /** 登录用户名 */
  username: string
  /** 登录 IP 地址 */
  ip: string
  /** 尝试时间 */
  loginTime: string
  /** 状态：0=成功 1=失败（与认证配置页登录日志筛选/渲染口径一致） */
  status: number
  /** 失败原因 */
  message?: string
}

/**
 * 安全策略配置
 */
export interface SecurityPolicy {
  loginFailureLockThreshold: number
  accountLockDuration: number
  passwordMinLength: number
  passwordRequireUppercase: boolean
  passwordRequireLowercase: boolean
  passwordRequireDigit: boolean
  passwordRequireSpecialChar: boolean
  passwordExpirationDays: number
  passwordHistoryLimit: number
  enableCaptcha: boolean
  captchaThreshold: number
  enableTwoFactorAuth: boolean
  enableIpWhitelist: boolean
  ipWhitelist?: string
}

/**
 * 获取 JWT 配置
 * @returns JWT 配置信息
 */
export function getJwtConfig(): Promise<JwtConfig> {
  return get<JwtConfig>('/admin-api/v1/auth/config/jwt')
}

/**
 * 更新 JWT 配置。
 * @param payload JWT 配置；secret 必须为非空且非全星号的密钥，不能保存脱敏占位值
 * @returns 请求完成的 Promise，不返回配置记录
 * @throws Error secret 为空或为全星号占位值；校验失败时不发送请求
 */
export async function updateJwtConfig(payload: Omit<JwtConfig, 'id' | 'createTime' | 'updateTime'>): Promise<void> {
  if (!payload.secret?.trim() || /^\*+$/.test(payload.secret.trim())) {
    throw new Error('请填写新的 JWT 密钥，不能保存脱敏值')
  }
  return put<void>('/admin-api/v1/auth/config/jwt', payload)
}

/** JWT 配置测试响应（后端 JwtTestResponse） */
export interface JwtTestResult {
  /** 按当前配置生成的测试 Token */
  token: string
  /** 解码后的 Token 载荷 */
  decoded?: Record<string, unknown>
  /** Token 校验是否通过 */
  isValid?: boolean
  issuedAt?: string
  expiresAt?: string
  issuer?: string
}

/**
 * 测试 JWT 配置：按当前配置生成并验证一个测试 Token，用于确认配置正确性
 * @param options 测试选项（可选），使用服务端当前已保存的配置而非编辑器草稿
 * @param options.expiresIn 测试 Token 有效期（秒，可选）
 * @param options.payload 自定义载荷（可选）
 */
export function testJwtConfig(options?: {
  expiresIn?: number
  payload?: Record<string, unknown>
}): Promise<JwtTestResult> {
  return post<JwtTestResult>('/admin-api/v1/auth/config/jwt/test', {
    expiresIn: options?.expiresIn,
    payload: options?.payload,
  })
}

/**
 * 查询 OAuth2 客户端列表。
 *
 * @deprecated system 库 oauth2_* 表已由 V92 退役，该端点默认返回 404；
 *     开放应用请改用 {@link listOpenApps}（/api/v1/open-apps）。
 * @returns OAuth2 客户端列表
 */
export function listOAuth2Clients(): Promise<OAuth2ClientConfig[]> {
  return get<OAuth2ClientConfig[]>('/admin-api/v1/auth/config/oauth2/clients')
}

/**
 * 创建 OAuth2 客户端。
 *
 * @deprecated 同 {@link listOAuth2Clients}；写端点同属受开关保护的路由组，默认不注册。
 * @param payload 客户端配置；PKCE、授权确认须显式为 boolean，三种 TTL 须为正安全整数
 * @returns 请求完成的 Promise，不返回客户端记录
 * @throws Error 设置缺失/无效，或公共授权码客户端未启用 PKCE；不发送请求
 */
export async function createOAuth2Client(
  payload: Omit<OAuth2ClientConfig, 'id' | 'createTime' | 'updateTime'>,
): Promise<void> {
  validateOAuth2Settings(payload)
  return post<void>('/admin-api/v1/oauth2/clients', payload)
}

/**
 * 更新 OAuth2 客户端配置。
 *
 * @deprecated 同 {@link listOAuth2Clients}；写端点同属受开关保护的路由组，默认不注册。
 * @param id 客户端 ID
 * @param payload 客户端配置；必须显式提供 PKCE、授权确认及三种正安全整数 TTL
 * @returns 请求完成的 Promise，不返回客户端记录
 * @throws Error 设置缺失/无效，或公共授权码客户端未启用 PKCE；不发送请求
 */
export async function updateOAuth2Client(
  id: string,
  payload: Omit<OAuth2ClientConfig, 'id' | 'createTime' | 'updateTime'>,
): Promise<void> {
  validateOAuth2Settings(payload)
  return put<void>(`/admin-api/v1/oauth2/clients/${encodeURIComponent(id)}`, payload)
}

/**
 * 删除 OAuth2 客户端。
 *
 * @deprecated 同 {@link listOAuth2Clients}；写端点同属受开关保护的路由组，默认不注册。
 * @param id 客户端 ID
 */
export function deleteOAuth2Client(id: string): Promise<void> {
  return del<void>(`/admin-api/v1/oauth2/clients/${encodeURIComponent(id)}`)
}

/**
 * 查询权限码列表（前端伪分页）。
 * 后端 GET 返回全量裸数组：type 筛选与分页切片均在本函数内完成，不支持模块筛选。
 * @param query page/size 分页参数（type 可选，按权限类型筛选：1=菜单 2=按钮 3=接口）
 * @returns PageResponse：list 为筛选后的当前页切片，total 为筛选后全量条数，非后端分页
 */
export async function listPermissions(query: PageQuery & { type?: number }): Promise<PageResponse<Permission>> {
  const all = await get<Permission[]>('/admin-api/v1/auth/config/permissions')
  const filtered = all.filter((item) => !query.type || item.type === query.type)
  const page = query.page || 1
  const size = query.size || 10
  return {
    list: filtered.slice((page - 1) * size, page * size),
    total: filtered.length,
    pageNum: page,
    pageSize: size,
    pages: Math.ceil(filtered.length / size),
    hasNext: page * size < filtered.length,
  }
}

/**
 * 创建权限码
 * @param payload 权限码信息
 */
export function createPermission(payload: Omit<Permission, 'id' | 'createTime' | 'updateTime'>): Promise<void> {
  return post<void>('/api/v1/auth/permissions', payload)
}

/**
 * 更新权限码
 * @param id 权限 ID
 * @param payload 权限码信息
 */
export function updatePermission(
  id: number,
  payload: Omit<Permission, 'id' | 'createTime' | 'updateTime'>,
): Promise<void> {
  return post<void>('/api/v1/auth/permissions/update', { ...payload, id })
}

/**
 * 删除权限码
 * @param id 权限 ID
 */
export function deletePermission(id: number): Promise<void> {
  return del<void>(`/api/v1/auth/permissions/${id}`)
}

/**
 * 同步权限码（从代码注解自动扫描生成）
 * @returns 同步统计信息
 */
export function syncPermissions(): Promise<{ addedPermissions: string[]; removedPermissions: string[] }> {
  return post<{ addedPermissions: string[]; removedPermissions: string[] }>(
    '/admin-api/v1/auth/config/permissions/sync',
  )
}

/**
 * 分页查询在线用户列表（认证配置页口径）
 * @param query 分页查询参数
 * @returns 在线用户分页结果；与 `/admin-api/v1/online-users` 的 `OnlineUser` 形状不同
 */
export function listOnlineUsers(query: PageQuery): Promise<PageResponse<AuthConfigSessionUser>> {
  return get<PageResponse<AuthConfigSessionUser>>(
    '/admin-api/v1/auth/config/sessions',
    query as unknown as Record<string, unknown>,
  )
}

/**
 * 按用户 ID 强退该用户的会话，不是终止单个认证中心会话。
 * @param sessionId 用户 ID（历史参数名，不是 sessionId 会话唯一标识）
 * @returns 请求完成的 Promise，具体失效范围由后端用户会话接口控制
 */
export function forceLogout(sessionId: string): Promise<void> {
  return post<void>(`/admin-api/v1/users/${encodeURIComponent(sessionId)}/sessions/revoke`)
}

/**
 * 按用户 ID 批量强退会话。
 * 去重后串行执行，首次失败即停止后续请求；已成功项不回滚。
 * @param sessionIds 用户 ID 列表（历史参数名）
 * @returns 所有唯一用户的请求均成功后兑现；不返回逐项结果
 */
export async function batchForceLogout(sessionIds: string[]): Promise<void> {
  for (const id of new Set(sessionIds)) await forceLogout(id)
}

/**
 * 获取会话管理配置
 * @returns 会话配置信息
 */
export function getSessionConfig(): Promise<SessionConfig> {
  return get<SessionConfig>('/admin-api/v1/auth/config/session')
}

/**
 * 更新会话管理配置
 * @param payload 会话配置信息
 */
export function updateSessionConfig(payload: Omit<SessionConfig, 'id' | 'createTime' | 'updateTime'>): Promise<void> {
  return put<void>('/admin-api/v1/auth/config/session', payload)
}

/**
 * 分页查询登录尝试记录
 * @param query 分页查询参数（可选用户名、成功状态筛选）
 * @returns 登录尝试记录分页结果
 */
export function listLoginAttempts(
  query: PageQuery & { username?: string; status?: number },
): Promise<PageResponse<LoginAttempt>> {
  return get<PageResponse<LoginAttempt>>(
    '/admin-api/v1/auth/config/login-logs',
    query as unknown as Record<string, unknown>,
  )
}

/**
 * 获取安全策略配置
 * @returns 安全策略信息
 */
export function getSecurityPolicy(): Promise<SecurityPolicy> {
  return get<SecurityPolicy>('/admin-api/v1/auth/config/security')
}

/**
 * 更新安全策略配置
 * @param payload 安全策略信息
 */
export function updateSecurityPolicy(payload: Omit<SecurityPolicy, 'id' | 'createTime' | 'updateTime'>): Promise<void> {
  return put<void>('/admin-api/v1/auth/config/security', payload)
}

/** 写入前验证必需的 OAuth2 安全设置，防止可选 DTO 字段缺失时静默保存不完整配置。 */
function validateOAuth2Settings(payload: OAuth2ClientConfig): void {
  if (
    payload.clientAuthenticationMethods.includes('none') &&
    payload.authorizationGrantTypes.includes('authorization_code') &&
    payload.requireProofKey !== true
  ) {
    throw new Error('公共授权码客户端必须启用 PKCE')
  }
  if (
    typeof payload.requireProofKey !== 'boolean' ||
    typeof payload.requireAuthorizationConsent !== 'boolean' ||
    [payload.accessTokenTimeToLive, payload.refreshTokenTimeToLive, payload.authorizationCodeTimeToLive].some(
      (value) => !Number.isSafeInteger(value) || value! <= 0,
    )
  ) {
    throw new Error('请明确设置 PKCE、授权确认及三种令牌有效期')
  }
}
