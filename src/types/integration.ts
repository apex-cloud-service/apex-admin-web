/**
 * 领域类型：集成中心与物联网（/integration/v1）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 集成中心：连接器与凭据（/integration/v1） ==================== */

/** 连接器配置（后端 ConnectorConfigResponse） */
export interface ConnectorConfig {
  id: number
  tenantId?: string
  /** 连接器类型：HTTP / WEBHOOK / WECHAT / CHUANGLAN 或 SPI 注册类型 */
  connectorType: string
  configKey: string
  /** 配置 JSON 文本 */
  configValue: string
  status?: number
  remark?: string
  version?: number
  createTime?: string
  updateTime?: string
}

/** 连接器创建请求（后端 ConnectorConfigCreateRequest） */
export interface ConnectorConfigCreatePayload {
  connectorType: string
  configKey: string
  configValue: string
  remark?: string
}

/** 连接器更新请求（后端 ConnectorConfigUpdateRequest，字段均可选） */
export interface ConnectorConfigUpdatePayload {
  connectorType?: string
  configKey?: string
  configValue?: string
  status?: number
  remark?: string
}

/** 租户级外部凭据元数据（后端 CredentialResponse，不含密文） */
export interface IntegrationCredential {
  id: number
  tenantId?: string
  credentialKey: string
  credentialType?: string
  /** 凭据版本号（轮换后递增） */
  versionNo?: number
  rotatedAt?: string
  createTime?: string
  updateTime?: string
}

/** 凭据注册请求（后端 CredentialRegisterRequest，secret 仅上行） */
export interface CredentialRegisterPayload {
  credentialKey: string
  credentialType?: string
  secret: string
}

/* ==================== 物联网设备与规则（/integration/v1/iot） ==================== */

/** 物联网设备（后端 DeviceResponse，不含凭据） */
export interface IotDevice {
  id: number
  tenantId?: string
  deviceKey: string
  certFingerprint?: string
  /** ONLINE / OFFLINE */
  status?: string
  firmwareVersion?: string
  labels?: Record<string, string>
  lastActiveAt?: string
  createTime?: string
  updateTime?: string
}

/** 设备注册请求（后端 DeviceRegisterRequest） */
export interface DeviceRegisterPayload {
  deviceKey: string
  certFingerprint?: string
  firmwareVersion?: string
  labels?: Record<string, string>
}

/** 设备注册响应（后端 DeviceRegisterResponse，secret 仅本次返回） */
export interface DeviceRegisterResult {
  id: number
  tenantId?: string
  deviceKey: string
  certFingerprint?: string
  status?: string
  firmwareVersion?: string
  /** 一次性设备凭据明文 */
  secret?: string
}

/** 设备遥测记录（后端 TelemetryResponse） */
export interface DeviceTelemetry {
  id: number
  deviceKey: string
  /** 遥测指标 JSON 文本 */
  metric: string
  recordedAt?: string
}

/** 物联网规则（后端 RuleResponse） */
export interface IotRule {
  id: number
  tenantId?: string
  ruleName: string
  /** 结构化条件 JSON（字段/操作符/阈值） */
  conditionJson: string
  /** 动作类型：NOTIFY / WEBHOOK / EVENT */
  actionType: string
  actionConfig?: string
  enabled: boolean
}

/** 规则创建请求（后端 RuleCreateRequest） */
export interface IotRuleCreatePayload {
  ruleName: string
  conditionJson: string
  actionType: string
  actionConfig?: string
  enabled?: boolean
}
