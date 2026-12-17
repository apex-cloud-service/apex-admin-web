/**
 * 领域类型：租户管理（/api/v2/platform/tenants）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 租户管理（/api/v2/platform/tenants，平台运维域） ==================== */

/** 租户（后端 TenantDTO） */
export interface TenantInfo {
  id: number
  /** 租户编码（全局唯一，创建后不可变更） */
  tenantCode: string
  tenantName: string
  /** 租户管理员用户 ID */
  adminUserId?: string
  /** 套餐标识 */
  packageCode?: string
  /** 有效期至 */
  expireTime?: string
  /** 状态：ACTIVE/DISABLED/FROZEN/DEACTIVATED/ARCHIVED */
  status: string
  /** 最大用户数（null 表示不限制） */
  maxUsers?: number | null
  /** 最大存储容量 MB（null 表示不限制） */
  maxStorageMb?: number | null
  remark?: string
  createTime?: string
  /** 乐观锁版本 */
  version?: number
}

/** 租户创建请求（后端 TenantCreateRequest） */
export interface TenantCreatePayload {
  /** 租户编码（1-64 位字母/数字/下划线/短横线，创建后不可变更） */
  tenantCode: string
  /** 租户名称（≤128） */
  tenantName: string
  adminUserId?: string
  /** 租户管理员登录名（B4 开通引导：与 adminPassword 同时提供时创建租户管理员账号） */
  adminUsername?: string
  /** 租户管理员初始密码（仅上行，不落本地） */
  adminPassword?: string
  packageCode?: string
  maxUsers?: number
  maxStorageMb?: number
  remark?: string
}

/** 租户状态流转动作（后端仅接受这些小写值） */
export type TenantAction = 'disable' | 'enable' | 'freeze' | 'unfreeze' | 'deactivate' | 'archive'

/** 租户生命周期动作请求（后端 TenantActionRequest） */
export interface TenantActionPayload {
  action: TenantAction
  /** 可选乐观锁版本 */
  expectedVersion?: number
}

/** 租户配额更新请求（后端 TenantQuotaUpdateRequest，null 表示不限制） */
export interface TenantQuotaPayload {
  maxUsers?: number | null
  maxStorageMb?: number | null
  expectedVersion?: number
}
