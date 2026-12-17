/**
 * 领域类型：数据源管理（/admin-api/v1/database/datasources）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 数据源管理（/admin-api/v1/database/datasources） ==================== */

/** 数据源（后端 DataSourceResponse，url/username 已脱敏） */
export interface DataSourceInfo {
  id: number
  name: string
  type: string
  driver: string
  url: string
  username: string
  poolSize?: number
  activeConnections?: number
  status?: string
  createdAt?: string
  updatedAt?: string
}

/** 数据源创建/更新请求体（后端 DataSourceRequest） */
export interface DataSourcePayload {
  name: string
  type: string
  driver: string
  url: string
  username: string
  password: string
  minIdle?: number
  maxPoolSize?: number
  connectionTimeout?: number
  idleTimeout?: number
}

/** 数据源连接池指标（后端 DataSourceMetricsResponse，时间单位毫秒） */
export interface DataSourceMetrics {
  totalConnections?: number
  activeConnections?: number
  idleConnections?: number
  waitingThreads?: number
  averageGetTime?: number
  averageUsageTime?: number
  maxWaitTime?: number
  totalConnectionsCreated?: number
  totalConnectionsFailed?: number
}
