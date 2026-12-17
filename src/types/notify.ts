/**
 * 领域类型：统一通知门面（/api/v2/office/notify）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 统一通知门面（/api/v2/office/notify，D1） ==================== */

/** 通知模板（后端 NotifyTemplateResponse） */
export interface NotifyTemplate {
  id: number
  tenantId?: string
  /** 模板编码（租户内唯一） */
  templateCode: string
  /** 默认通道：INBOX/FEISHU/DINGTALK/WECOM/SMS/EMAIL */
  channel: string
  title?: string
  /** 正文模板（含 ${key} 占位符） */
  body: string
  /** 参数契约 JSON 文本 */
  paramsSchema?: string
  /** ENABLED / DISABLED */
  status?: string
  createTime?: string
  updateTime?: string
}

/** 通知模板创建请求（后端 CreateNotifyTemplateRequest） */
export interface NotifyTemplateCreatePayload {
  templateCode: string
  channel: string
  title?: string
  body: string
  paramsSchema?: string
  status?: string
}

/** 通知模板更新请求（后端 UpdateNotifyTemplateRequest，字段均可选） */
export interface NotifyTemplateUpdatePayload {
  templateCode?: string
  channel?: string
  title?: string
  body?: string
  paramsSchema?: string
  status?: string
}

/** 通知投递留痕（后端 NotifyRequestRecordResponse） */
export interface NotifyRequestRecord {
  id: number
  tenantId?: string
  channel: string
  templateCode: string
  /** 接收目标 JSON 数组文本 */
  recipient: string
  /** 渲染参数 JSON 对象文本 */
  params?: string
  /** PENDING / SUCCESS / FAILED */
  status: string
  errorMessage?: string
  outboxEventId?: number
  createTime?: string
  updateTime?: string
}
