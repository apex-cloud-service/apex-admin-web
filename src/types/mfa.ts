/**
 * 领域类型：MFA 与 IP 访问控制（/api/mfa、/api/ip-access-control）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 多因素认证 MFA（/api/mfa、/api/v1/mfa，认证中心） ==================== */

/** MFA 类型 */
export type MfaType = 'TOTP' | 'SMS' | 'EMAIL'

/** 用户 MFA 配置（后端 MfaConfig；type/status 为枚举名） */
export interface MfaConfigInfo {
  id?: number
  userId?: string
  tenantId?: string
  type: MfaType | 'BACKUP_CODE'
  status: 'PENDING' | 'ACTIVE' | 'DISABLED' | 'LOCKED'
  secret?: string
  backupCodes?: string
  deviceInfo?: string
  lastVerifiedAt?: string
  failedAttempts?: number
  createdAt?: string
  updatedAt?: string
}

/** TOTP 初始化结果（后端 TotpSetupInfo） */
export interface TotpSetupInfo {
  secret: string
  qrCodeUrl: string
  manualEntryKey: string
}

/** TOTP 激活结果（后端 MfaActivationResult） */
export interface MfaActivationResult {
  success: boolean
  backupCodes: string[]
}

/** 备用码重生成结果（后端 BackupCodesResult） */
export interface BackupCodesResult {
  codes: string[]
}

/* ==================== IP 访问控制（/api/ip-access-control，认证中心） ==================== */

/** IP 访问规则（后端 IpAccessControl） */
export interface IpAccessRule {
  id: number
  tenantId?: string
  /** IP 地址（支持 IP/CIDR/通配符） */
  ipAddress: string
  type: 'WHITELIST' | 'BLACKLIST'
  description?: string
  enabled: boolean
  priority?: number
  /** 过期时间（黑名单可设置有效期） */
  expiresAt?: string
  createdAt?: string
  createdBy?: string
  updatedAt?: string
  updatedBy?: string
}

/* ==================== 工作流定义管理类型见 types/workflow.ts ==================== */
