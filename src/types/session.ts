/**
 * 领域类型：会话管理（/auth/v1/sessions）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 会话管理（/auth/v1/sessions，认证中心 A4） ==================== */

/** 用户会话（后端 SessionDTO） */
export interface AuthSession {
  id: number
  tenantId?: string
  userId: number
  /** 会话唯一标识（终止会话时使用） */
  sessionId: string
  deviceId?: string
  deviceType?: string
  clientIp?: string
  userAgent?: string
  lastActiveAt?: string
  expiresAt?: string
  /** ACTIVE / EXPIRED / TERMINATED / KICKED_OUT */
  status?: string
  createdAt?: string
}

/** 在线用户条目（后端 SessionEntity） */
export interface OnlineSession {
  id: number
  tenantId?: string
  sessionId?: string
  userId?: number
  tokenId?: number
  deviceType?: string
  deviceId?: string
  deviceName?: string
  ipAddress?: string
  userAgent?: string
  location?: string
  status?: string
  createdAt?: string
  lastActiveAt?: string
  expiresAt?: string
}

/** 在线用户统计（后端 OnlineStatistics） */
export interface OnlineStatistics {
  totalOnlineUsers: number
  datetime?: string
  timestamp?: string
}
