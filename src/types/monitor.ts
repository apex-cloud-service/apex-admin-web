/**
 * 领域类型：监控大盘与日志（/admin-api/v1/monitor|login-logs|audit-logs|api-call-logs|online-users）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 监控大盘类型（/admin-api/v1/monitor/*） ==================== */

/** 监控概览（overview） */
export interface MonitorOverview {
  application: string
  version: string
  status: string
  uptimeSeconds: number
  startTime?: string
  datetime?: string
  timestamp: number
  /** 已使用 JVM 堆内存（字节） */
  heapUsed: number
  /** JVM 堆内存上限（字节） */
  heapMax: number
  /** 堆内存使用比例，0～1；展示百分数时乘 100 */
  heapUsedPercent: number
  /** 非堆内存 */
  nonHeapUsed: number
  /** CPU 使用率 0~1 */
  cpuUsage: number
  systemCpuUsage: number
  /** 线程 */
  threadCount: number
  /** 活跃会话数（Redis 派生，NaN 表示不可用） */
  activeSessions?: number
  /** 累计请求量（进程启动以来累计，并非自然日统计） */
  totalRequests: number
  /** 4xx 错误数 */
  error4xx: number
  /** 5xx 错误数 */
  error5xx: number
  /** 平均响应时间（秒） */
  avgResponseTime: number
  /** 网关请求量 */
  gatewayRequests: number
  /** 限流拒绝次数 */
  rateLimitRejected: number
  /** 熔断打开次数 */
  circuitBreakerOpened: number
  /** 登录失败次数 */
  loginFailed: number
  /** 核心业务：登录成功 */
  loginSuccess: number
  /** 核心业务：注册 */
  registerCount: number
  /** 核心业务：上传 */
  uploadCount: number
}

/** 系统资源监控（system）：内存/CPU/磁盘/网络/JVM/线程/GC */
export interface MonitorSystem {
  datetime?: string
  timestamp: number
  jvm: {
    /** 已使用堆内存（字节） */
    heapUsed: number
    heapCommitted: number
    /** 堆内存上限（字节） */
    heapMax: number
    nonHeapUsed: number
    nonHeapCommitted: number
    /** 堆内存使用比例，0～1；展示百分数时乘 100 */
    heapUsedPercent: number
    /** 累计 GC 停顿耗时（毫秒） */
    gcPauseTotal: number
    gcPauseCount: number
    classLoaded: number
    classUnloaded: number
    bufferUsed: number
  }
  cpu: {
    processUsage: number
    systemUsage: number
    cores: number
    loadAverage?: number
  }
  process: {
    uptimeSeconds: number
    startTime?: string
    residentMemory?: number
    virtualMemory?: number
    openFiles?: number
    maxFiles?: number
  }
  threads: {
    live: number
    peak: number
    daemon: number
  }
  disk: DiskUsage[]
  network: NetworkUsage[]
  /** 阻塞 IO 线程池快照 */
  blockingIo: Record<string, BlockingIoPool>
}

/** 磁盘使用情况 */
export interface DiskUsage {
  mount: string
  type: string
  /** 磁盘总容量（字节） */
  total: number
  /** 空闲容量（字节） */
  free: number
  /** 可用容量（字节） */
  usable: number
  usedPercent: number
}

/** 网络使用情况 */
export interface NetworkUsage {
  name: string
  up: boolean
  speedMbps: number
  rxBytes: number
  txBytes: number
  rxBytesPerSec: number
  txBytesPerSec: number
  rxPackets: number
  txPackets: number
  rxErrors: number
  txErrors: number
  rxDropped: number
  txDropped: number
  /** 错误比例，展示百分数时乘 100 */
  errorRate: number
  /** 带宽利用比例，展示百分数时乘 100 */
  bandwidthUtilization: number
  activeConnections: number
  available: boolean
}

/** 阻塞 IO 线程池快照 */
export interface BlockingIoPool {
  maxThreads: number
  queueCapacity: number
  activeTasks: number
  queuedTasks: number
  completedTasks: number
  /** 线程池饱和比例，展示百分数时乘 100 */
  saturation: number
  up: boolean
}

/** 中间件监控（middleware）：MySQL/Redis/MQ/SkyWalking */
export interface MonitorMiddleware {
  datetime?: string
  timestamp: number
  mysql: {
    available: boolean
    driver?: string
    activeConnections: number
    maxConnections: number
    idleConnections: number
    /** 活跃连接占比，展示百分数时乘 100 */
    activeConnectionRatio: number
    totalRequests?: number
    totalErrors?: number
    slowSqlCount?: number
  }
  redis: {
    available: boolean
    healthy?: boolean
    nodes?: number
    up?: boolean
    activeSessions?: number
    ipBlacklistSize?: number
    tokenBlacklistSize?: number
    lastSuccessTimestamp?: number
  }
  mq: {
    available: boolean
    type?: string
    nameServer?: string
    producerGroup?: string
    producerStatus?: string
    topics?: number
  }
  tracing: TracingStats
}

/** 链路追踪统计（SkyWalking，对应后端 MonitorMiddlewareResponse.TracingStats） */
export interface TracingStats {
  available: boolean
  type: string
  endpoint: string | null
  samplingRate: number
  spansPending: number
  spansDropped: number
}

/** 治理监控（governance）：Sentinel 熔断/限流 + 网关流量 */
export interface MonitorGovernance {
  datetime?: string
  timestamp: number
  sentinel: {
    enabled: boolean
    flowRules: SentinelRule[]
    degradeRules: SentinelRule[]
    authorityRules: SentinelRule[]
    paramFlowRules: SentinelRule[]
  }
  security: {
    rateLimitRejected: number
    circuitBreakerOpened: number
    ipBlocked: number
    loginFailed: number
    xssIntercepted: number
    antiReplayRejected: number
    repeatSubmitRejected: number
  }
  circuitBreakers: CircuitBreakerState[]
  gateway: GatewayStats
}

/** Sentinel 规则摘要 */
export interface SentinelRule {
  resource: string
  grade: string
  count: number
  strategy?: string
  controlBehavior?: string
  timeWindow?: number
  enabled: boolean
}

/** 熔断器状态 */
export interface CircuitBreakerState {
  name: string
  state: string
  failureRate?: number
  slowCallRate?: number
  bufferedCalls?: number
  failedCalls?: number
  notPermittedCalls?: number
}

/** 网关统计 */
export interface GatewayStats {
  totalRequests: number
  error4xx: number
  error5xx: number
  avgResponseTime: number
  maxResponseTime: number
  currentQps: number
  currentTps: number
  peakQps: number
  /** 成功比例，展示百分数时乘 100 */
  successRate: number
  /** P50 响应耗时（毫秒） */
  p50ResponseTime: number
  /** P95 响应耗时（毫秒） */
  p95ResponseTime: number
  /** P99 响应耗时（毫秒） */
  p99ResponseTime: number
  topPaths: PathTraffic[]
}

/** 网关路径流量 */
export interface GatewayPathTraffic {
  path: string
  method?: string
  count: number
  avgTime: number
  maxTime: number
  errorCount: number
  errorRate: number
}

/** 接口路径流量统计（调用量、耗时与错误率） */
export interface PathTraffic {
  path: string
  method?: string
  count: number
  /** 平均耗时（毫秒） */
  avgTime: number
  maxTime?: number
  errorCount?: number
  /** 错误比例，展示百分数时乘 100 */
  errorRate: number
}

/** 核心业务监控（business） */
export interface MonitorBusiness {
  datetime?: string
  timestamp: number
  metrics: BusinessMetricPoint[]
  trends: BusinessTrend[]
}

/** 业务指标点 */
export interface BusinessMetricPoint {
  key: string
  name: string
  value: number
  unit?: string
}

/** 业务趋势（按时间窗） */
export interface BusinessTrend {
  name: string
  key: string
  points: { time: string; value: number }[]
}

/** 数据库配置（部署配置采集用） */
export interface DatabaseConfig {
  /** 数据库类型 */
  dbType: 'mysql' | 'postgresql'
  /** 主机地址 */
  host: string
  /** 端口 */
  port: number
  /** 数据库名 */
  database: string
  /** 用户名 */
  username: string
  /** 连接参数（可选） */
  connectionParams?: string
  /** 部署环境 */
  environment: 'dev' | 'test' | 'prod'
}

/** 数据库连接测试结果 */
export interface DatabaseTestResult {
  /** 是否成功 */
  success: boolean
  /** 提示信息 */
  message: string
  /** 数据库版本（成功时返回） */
  version?: string
}

/** 部署配置生成结果 */
export interface DeploymentConfigResult {
  /** YAML 格式配置 */
  yaml: string
  /** 环境变量格式配置 */
  env: string
  /** Docker Compose 配置（可选） */
  dockerCompose?: string
}

/** 当前数据库信息 */
export interface CurrentDatabaseInfo {
  /** 数据库类型 */
  type: string
  /** 数据库版本 */
  version: string
  /** 驱动版本 */
  driverVersion?: string
}
