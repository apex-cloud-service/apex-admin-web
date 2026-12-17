/**
 * 领域类型：租户套餐与能力运营（/api/v2/tenant-packages、/capabilities）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 租户套餐（/api/v2/tenant-packages，平台 ADMIN） ==================== */

/** 租户套餐（后端 TenantPackageEntity） */
export interface TenantPackage {
  id: number
  /** 套餐编码（租户内唯一，创建后不可变更） */
  packageCode: string
  packageName: string
  /** 可用菜单 ID 集合（空集合语义 = 全量放行） */
  menuIds?: number[]
  /** 可用权限码集合（空集合语义 = 全量放行） */
  permissionCodes?: string[]
  /** 能力订阅编码集合（对应能力目录 code；空集合 = 未订阅，全量须列出目录全部编码） */
  features?: string[]
  /** 0=停用 1=正常 */
  status?: number
  remark?: string
  createTime?: string
  updateTime?: string
  /** 乐观锁版本 */
  version?: number
}

/** 套餐创建/更新请求（后端 TenantPackageRequest） */
export interface TenantPackagePayload {
  packageCode: string
  packageName: string
  menuIds?: number[]
  permissionCodes?: string[]
  features?: string[]
  status?: number
  remark?: string
}

/* ==================== 能力目录与计量（/api/v2/capabilities、/api/v2/capability-usage） ==================== */

/** 能力目录条目（后端 CapabilityCatalog.Capability） */
export interface CapabilityInfo {
  code: string
  name: string
  /** 所属能力中心 */
  center: string
  /** 承载组件 */
  component: string
  /** 对外开放 scope 清单 */
  openScopes: string[]
  description?: string
}

/** 能力用量（后端 CapabilityUsageDTO，按租户 × 能力聚合） */
export interface CapabilityUsage {
  tenantId: string
  capability: string
  callCount: number
  /** 已用存储字节数（仅 file-storage，单租户查询填充，降级为 null） */
  storageUsageBytes?: number | null
  /** 设备总数（仅 iot-device，单租户查询填充，降级为 null） */
  deviceCount?: number | null
  /** 站内信总量（仅 office-message，单租户查询填充，降级为 null） */
  messageCount?: number | null
}
