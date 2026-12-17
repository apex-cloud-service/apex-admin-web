/**
 * 领域类型：运维健康（/api/v2/operations）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 运维健康（/api/v2/operations） ==================== */

/** 健康状态 */
export type HealthStatus = 'UP' | 'DEGRADED' | 'DOWN' | 'UNKNOWN'

/** 健康报告条目 */
export interface HealthReportItem {
  id: string
  name: string
  status: HealthStatus
  scope?: string
  service?: string
  instance?: string
  sampledAt?: string
  source?: string
  evidence?: string
  recommendation?: string
  ruleVersion?: string
}

/** 健康报告分组 */
export interface HealthReportGroup {
  category: string
  title: string
  status: HealthStatus
  items: HealthReportItem[]
}

/** 健康报告（后端 HealthReportResponse） */
export interface HealthReport {
  generatedAt: string
  service?: string
  instance?: string
  scope?: string
  scopeNotice?: string
  ruleVersion?: string
  overallStatus: HealthStatus
  summary?: string
  counts?: {
    up: number
    degraded: number
    down: number
    unknown: number
    notConfigured: number
  }
  groups?: HealthReportGroup[]
}

/** 健康快照（后端 HealthSnapshotDTO） */
export interface HealthSnapshot {
  id: number
  captureSource?: string
  serviceName?: string
  instanceId?: string
  scope?: string
  ruleVersion?: string
  overallStatus: HealthStatus
  summary?: string
  integrity?: string
  upCount?: number
  degradedCount?: number
  downCount?: number
  unknownCount?: number
  notConfiguredCount?: number
  generatedAt?: string
  createTime?: string
}

/** 健康趋势数据点 */
export interface HealthTrendPoint {
  generatedAt: string
  overallStatus: HealthStatus
  upCount?: number
  degradedCount?: number
  downCount?: number
  unknownCount?: number
  notConfiguredCount?: number
}

/** 健康趋势（后端 HealthTrendDTO） */
export interface HealthTrend {
  from?: string
  to?: string
  sampleCount: number
  ruleVersions?: string[]
  distribution?: Array<{ status: string; count: number }>
  startStatus?: HealthStatus
  endStatus?: HealthStatus
  improving?: boolean
  points?: HealthTrendPoint[]
}

/** 租户健康汇总（后端 TenantHealthSummaryDTO） */
export interface TenantHealthSummary {
  snapshotAt?: string
  overallStatus: HealthStatus
  summary?: string
  scope?: string
  scopeNotice?: string
  riskCounts?: { healthy: number; degraded: number; down: number; unknown: number }
  recentTrend?: Array<{ generatedAt: string; overallStatus: HealthStatus }>
}

/** 健康快照导出任务（后端 HealthExportTaskDTO） */
export interface HealthExportTask {
  id: number
  queryFrom?: string
  queryTo?: string
  queryStatus?: string
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
  attempts?: number
  lastError?: string
  fileName?: string
  rowCount?: number
  completedAt?: string
  createTime?: string
}
