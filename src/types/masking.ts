/**
 * 领域类型：数据脱敏（/api/v1/masking）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 数据脱敏（/api/v1/masking，规则为启动配置只读） ==================== */

/** 脱敏规则（后端 JsonFieldMasker.Rule，type 为 MaskType 枚举名） */
export interface MaskingRule {
  /** 脱敏类型（PHONE/ID_CARD/EMAIL/NAME/BANK_CARD/ADDRESS/IP_ADDRESS/CUSTOM） */
  type: string
  /** 自定义保留区间（仅 CUSTOM 类型有值，其余为 null） */
  customRule?: string | null
}

/** 批量脱敏响应（后端 MaskingBatchData，documents 与入参结构一致、敏感字段已脱敏） */
export interface MaskingBatchResult {
  /** 实际使用的规则版本 */
  version: string
  /** 脱敏后的文档数组 */
  documents: unknown[]
}
