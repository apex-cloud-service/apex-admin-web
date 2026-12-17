/**
 * 领域类型：开放平台应用（/api/v1/open-apps）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 开放平台应用（/api/v1/open-apps，D2） ==================== */

/** 开放应用（后端 OpenAppResponse） */
export interface OpenApp {
  clientId: string
  appName: string
  description?: string
  redirectUris?: string[]
  scopes?: string[]
  /** 限流档 */
  rateLimitTier?: string
  contact?: string
  /** ENABLED / DISABLED */
  status?: string
  createdAt?: string
  /** 客户端密钥明文，仅创建/重置响应返回一次 */
  clientSecret?: string
  /** 主体用户ID，必须为同租户的启用用户；文件/工作流开放写必填 */
  subjectUserId?: number
}

/** 开放应用创建/更新请求（后端 OpenAppRequest） */
export interface OpenAppPayload {
  clientId?: string
  clientSecret?: string
  appName?: string
  description?: string
  redirectUris?: string[]
  scopes?: string[]
  rateLimitTier?: string
  contact?: string
  status?: string
  /** 主体用户ID，必须为同租户的启用用户；文件/工作流开放写必填 */
  subjectUserId?: number
}

/** 开放应用迁移注册条目（后端 OpenAppRegistrationRequest，secret 为哈希） */
export interface OpenAppRegistrationPayload {
  clientId: string
  /** 客户端密钥（迁移场景传哈希占位，明文密钥不由本接口上行） */
  clientSecret?: string
  appName?: string
  description?: string
  redirectUris?: string[]
  scopes?: string[]
  rateLimitTier?: string
  contact?: string
  enabled?: boolean
  subjectUserId?: number
  subjectValidated?: boolean
}

/** 开放应用迁移导入条目（后端 OpenAppImportRequest） */
export interface OpenAppImportItem {
  registration: OpenAppRegistrationPayload
  importId: string
  sourceFingerprint?: string
  hashAlgorithm?: string
  secretHash?: string
}

/** 开放应用迁移导入汇总（后端 Summary，失败项只含异常类型名） */
export interface OpenAppMigrationSummary {
  total: number
  succeeded: number
  failures: Array<{ importId: string; success: boolean; error: string }>
}

/** 开放 scope 目录条目（后端 /api/v1/open-apps/scopes，与创建校验同源注册表） */
export interface OpenAppScope {
  scope: string
  /** 该 scope 映射的后端权限码 */
  permission: string
}
