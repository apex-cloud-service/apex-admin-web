/**
 * 领域类型：跨域只读聚合概览（GET /api/v2/overview）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 跨域只读聚合概览（GET /api/v2/overview，D5） ==================== */

/** 聚合数据源结果（UP=可用 DEGRADED=降级） */
export interface OverviewSourceResult {
  status: 'UP' | 'DEGRADED'
  data?: Record<string, unknown> | null
  error?: string
}

/** 跨域概览响应；前端读取 /api/v2/overview，与内部 /internal/v1/overview 共用模型，浏览器不调用内部端点。 */
export interface CrossDomainOverview {
  tenantId: string
  generatedAt?: string
  /** 任一数据源降级时为 true */
  degraded: boolean
  sources: Record<string, OverviewSourceResult>
}

/** 我的事项区块领域（工作流/办公审批/站内信/近期日程/系统通知） */
export type AgendaDomain = 'workflow' | 'office-approval' | 'message' | 'calendar' | 'notification'

/** 五域聚合展示条目；各域适配为统一标题、类型与跳转等字段，时间值保持后端原值。 */
export interface AgendaItem {
  domain: AgendaDomain
  /** 原始类型（TASK / messageType / msgType / APPROVAL / EVENT） */
  kind: string
  title: string
  subtitle?: string
  /** 后端原值，不做时区换算 */
  time?: string
  unread?: boolean
  /** 条目主键（通知为数字主键用于标记已读；日程为字符串事件 ID） */
  id?: number | string
  /** 条目级行内操作失败文案（如标记已读失败） */
  actionError?: string
  /** 无独立页面的区块（系统通知）留空，不跳转 */
  href?: string
  hrefLabel?: string
}

/** 我的事项区块状态 */
export interface AgendaSection {
  domain: AgendaDomain
  label: string
  items: AgendaItem[]
  loading: boolean
  /** 区块级错误文案，不弹全局提示 */
  error: string | null
  /** 「仅展示前 N 条」口径标注 */
  truncated: boolean
  /** 可信 total，或「总数未知（接口返回列表）」 */
  totalHint?: string
}

/** 设备影子（后端 DeviceShadowResponse，desired/reported 为 JSON 节点） */
export interface DeviceShadow {
  id: number
  tenantId?: string
  deviceKey: string
  /** 期望状态（解析后的 JSON） */
  desired?: Record<string, unknown> | null
  /** 上报状态（解析后的 JSON） */
  reported?: Record<string, unknown> | null
  /** 原始 JSON 文本（排障用） */
  desiredRaw?: string
  reportedRaw?: string
  /** 影子版本（乐观锁） */
  version?: number
  createTime?: string
  updateTime?: string
}

/** 设备命令（后端 CommandResponse，payload 为 JSON 文本） */
export interface DeviceCommand {
  commandId: string
  deviceKey: string
  /** PENDING / SENT / ACK / TIMEOUT */
  status: string
  payload?: string
  sentAt?: string
  ackedAt?: string
  timeoutAt?: string
  /** true 表示 commandId 已存在，本次为幂等重放 */
  duplicate?: boolean
}

/** 命令下发请求（后端 CommandDispatchRequest，payload 为对象） */
export interface CommandDispatchPayload {
  /** 业务命令 ID（租户内唯一，幂等键） */
  commandId: string
  payload: Record<string, unknown>
  /** 超时秒数（缺省 60，上限 3600） */
  timeoutSeconds?: number
}

/** 知识空间（后端 KnowledgeSpaceDTO） */
export interface KnowledgeSpace {
  id: number
  name: string
  description?: string
  /** 0=停用 1=正常 */
  status: number
  createTime?: string
  updateTime?: string
}

/** 知识文档（后端 KnowledgeDocumentDTO） */
export interface KnowledgeDocument {
  id: number
  spaceId: number
  title: string
  /** UPLOAD / MANUAL */
  sourceType: string
  contentType?: string
  /** 文件大小（字节） */
  fileSize?: number
  /** PENDING / PARSING / PARSED / FAILED */
  parseStatus: string
  parseError?: string
  chunkCount: number
  /** NONE / PENDING / INDEXED / INDEXED_LEXICAL / FAILED */
  indexStatus: string
  createTime?: string
  updateTime?: string
}

/** 后台文档清理记录；COMPLETED 为最近清理已确认，后台复核不保证永久物理擦除。 */
export interface KnowledgeDocumentCleanupDTO {
  documentId: number
  title: string
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  errorMessage: string | null
  attempts: number
  updatedAt: string
  nextRetryAt: string | null
}

/** 知识分块预览（后端 KnowledgeChunkDTO，不含向量） */
export interface KnowledgeChunk {
  id: number
  seq: number
  content: string
  tokenEstimate?: number
}

/** 知识检索命中条目（后端 KbSearchItemDTO） */
export interface KbSearchItem {
  chunkId: number
  documentId: number
  documentTitle: string
  spaceId: number
  spaceName: string
  content: string
  /** <em> 高亮片段（可能为空） */
  highlight?: string
  score: number
}

/** 知识检索结果（后端 KbSearchResultDTO） */
export interface KbSearchResult {
  total: number
  /** 是否实际启用向量语义检索（false 表示词法结果或未启用） */
  hybridUsed: boolean
  items: KbSearchItem[]
}

/** 知识问答会话（后端 KbConversationDTO） */
export interface KbConversation {
  id: number
  title?: string
  createTime?: string
  updateTime?: string
}

/** 问答引用溯源（后端 CitationDTO） */
export interface KbCitation {
  index: number
  chunkId: number
  documentId: number
  documentTitle: string
  spaceId: number
  snippet: string
}

/** 知识问答消息（后端 KbMessageDTO） */
export interface KbMessage {
  id: number
  conversationId: number
  /** USER / ASSISTANT */
  role: string
  content: string
  citations?: KbCitation[]
  createTime?: string
}
