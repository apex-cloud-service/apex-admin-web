/**
 * 领域类型：站内信与消息模板（/api/v1/messages、/admin-api/v1/message-templates）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 站内信与消息模板（/api/v1/messages、/admin-api/v1/message-templates） ==================== */

/** 站内信（后端 MessageDTO，inbox/sent 返回纯数组） */
export interface InternalMessage {
  /** 消息 ID */
  id: number
  /** 消息编码 */
  messageCode?: string
  /** 消息主题 */
  subject: string
  /** 消息内容 */
  content: string
  /** 消息类型（SYSTEM/NOTICE/TASK/ALERT） */
  messageType?: string
  /** 优先级（LOW/NORMAL/HIGH/URGENT） */
  priority?: string
  /** 发送人 ID */
  senderId?: number
  /** 发送人姓名 */
  senderName?: string
  /** 发送时间 */
  sendTime?: string
  /** 过期时间 */
  expireTime?: string
  /** 消息状态 */
  status?: string
  /** 当前用户是否已读 */
  readStatus: boolean
  /** 阅读时间 */
  readTime?: string
}

/** 站内信发送请求体（后端 SendMessageRequest，接收人为系统用户 ID 列表） */
export interface SendMessagePayload {
  /** 消息主题（必填，最长 200） */
  subject: string
  /** 消息内容（必填，最长 16000） */
  content: string
  /** 消息类型（SYSTEM/NOTICE/TASK/ALERT，可选） */
  messageType?: string
  /** 优先级（LOW/NORMAL/HIGH/URGENT，可选） */
  priority?: string
  /** 接收人系统用户 ID 列表（必填，最多 100 个） */
  recipientIds: number[]
  /** 过期时间（可选） */
  expireTime?: string
  /** 关联模板 ID（可选） */
  templateId?: number
}

/** 站内信消息模板（后端 MessageTemplateDTO） */
export interface MessageTemplate {
  /** 模板 ID（创建时留空） */
  id?: number
  /** 模板编码（唯一标识） */
  templateCode: string
  /** 模板名称 */
  templateName: string
  /** 模板类型 */
  templateType?: string
  /** 模板内容 */
  templateContent: string
  /** 模板变量 */
  variables?: Record<string, unknown>
  /** 是否启用 */
  enabled: boolean
}
