<!--
  监控大盘
  ------------------------------------------------------------------
  全量性能监控看板，数据来自 /admin-api/v1/monitor/* 聚合接口：
  - 概览：应用状态/运行时长/堆内存/CPU/线程/活跃会话
  - 系统：JVM 内存、CPU、磁盘、网络、线程、GC、阻塞 IO 池
  - 中间件：MySQL、Redis、消息中间件、SkyWalking
  - 治理：Sentinel 熔断/限流规则与计数、网关流量
  - 业务：核心业务指标
  默认每 10 秒自动刷新。
-->
<template>
  <div class="monitor-dashboard">
    <!-- 顶部概览指标卡 -->
    <el-row :gutter="16" class="stat-row">
      <el-col v-for="item in overviewCards" :key="item.label" :xs="12" :sm="6" :lg="4">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value" :class="{ warn: item.warn }">{{ item.value }}</div>
          <div class="stat-label">{{ item.label }}</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 自动刷新开关 -->
    <div class="refresh-bar">
      <el-switch v-model="autoRefresh" active-text="自动刷新（10s）" />
      <el-button size="small" :icon="Refresh" :loading="loading" @click="loadAll">立即刷新</el-button>
      <span class="update-time">最近更新：{{ lastUpdate }}</span>
    </div>

    <el-row :gutter="16">
      <!-- JVM 内存 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="panel">
          <template #header>JVM 内存</template>
          <div ref="memChartRef" class="chart" />
          <div class="panel-meta">
            <span>堆使用 {{ formatBytes(system?.jvm?.heapUsed) }} / {{ formatBytes(system?.jvm?.heapMax) }}</span>
            <span>GC 次数 {{ system?.jvm?.gcPauseCount ?? 0 }} · 累计 {{ formatMs(system?.jvm?.gcPauseTotal) }}</span>
          </div>
        </el-card>
      </el-col>

      <!-- CPU -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="panel">
          <template #header>CPU 使用率（近 5 分钟）</template>
          <div ref="cpuChartRef" class="chart" />
          <div class="panel-meta">
            <span>核数 {{ system?.cpu?.cores ?? '-' }}</span>
            <span>负载均值 {{ system?.cpu?.loadAverage ?? '-' }}</span>
          </div>
        </el-card>
      </el-col>

      <!-- 线程 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="panel">
          <template #header>JVM 线程</template>
          <div ref="threadChartRef" class="chart" />
          <div class="panel-meta">
            <span>当前 {{ system?.threads?.live ?? 0 }} · 峰值 {{ system?.threads?.peak ?? 0 }}</span>
            <span>守护线程 {{ system?.threads?.daemon ?? 0 }}</span>
          </div>
        </el-card>
      </el-col>

      <!-- 磁盘 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="panel">
          <template #header>磁盘使用</template>
          <div ref="diskChartRef" class="chart" />
        </el-card>
      </el-col>

      <!-- 网络 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="panel">
          <template #header>网络收发（近 5 分钟）</template>
          <div ref="netChartRef" class="chart" />
        </el-card>
      </el-col>

      <!-- 网络质量 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="panel">
          <template #header>网络质量监控</template>
          <div ref="netQualityChartRef" class="chart" />
          <div class="panel-meta network-quality-meta">
            <div v-for="net in activeNetworks" :key="net.name" class="network-item">
              <div class="network-name">{{ net.name }}</div>
              <div class="network-stats">
                <span
                  >错误率:
                  <b :class="getErrorRateClass(net.errorRate)">{{ (net.errorRate * 100).toFixed(3) }}%</b></span
                >
                <span
                  >丢包: <b>{{ net.rxDropped + net.txDropped }}</b></span
                >
                <span
                  >带宽: <b>{{ (net.bandwidthUtilization * 100).toFixed(1) }}%</b></span
                >
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 阻塞 IO 线程池 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="panel">
          <template #header>阻塞 IO 线程池饱和度</template>
          <div ref="poolChartRef" class="chart" />
        </el-card>
      </el-col>

      <!-- MySQL -->
      <el-col :xs="24" :lg="6">
        <el-card shadow="never" class="panel">
          <template #header>MySQL</template>
          <div class="middleware-body">
            <el-progress
              type="dashboard"
              :percentage="mysqlPercent"
              :color="progressColor(mysqlPercent)"
              :width="120"
            />
            <div class="kv-list">
              <div>
                <span>驱动</span><b>{{ middleware?.mysql?.driver || '-' }}</b>
              </div>
              <div>
                <span>活动连接</span
                ><b
                  >{{ middleware?.mysql?.activeConnections ?? '-' }} / {{ middleware?.mysql?.maxConnections ?? '-' }}</b
                >
              </div>
              <div>
                <span>空闲连接</span><b>{{ middleware?.mysql?.idleConnections ?? '-' }}</b>
              </div>
              <div>
                <span>累计请求</span><b>{{ middleware?.mysql?.totalRequests ?? '-' }}</b>
              </div>
              <div>
                <span>累计错误</span><b>{{ middleware?.mysql?.totalErrors ?? '-' }}</b>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- Redis -->
      <el-col :xs="24" :lg="6">
        <el-card shadow="never" class="panel">
          <template #header>Redis</template>
          <div class="middleware-body">
            <el-tag :type="redisHealthy ? 'success' : 'danger'" size="large">
              {{ redisHealthy ? '健康' : '不可用' }}
            </el-tag>
            <div class="kv-list">
              <div>
                <span>节点数</span><b>{{ middleware?.redis?.nodes ?? '-' }}</b>
              </div>
              <div>
                <span>活跃会话</span><b>{{ middleware?.redis?.activeSessions ?? '-' }}</b>
              </div>
              <div>
                <span>IP 黑名单</span><b>{{ middleware?.redis?.ipBlacklistSize ?? '-' }}</b>
              </div>
              <div>
                <span>Token 黑名单</span><b>{{ middleware?.redis?.tokenBlacklistSize ?? '-' }}</b>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 消息中间件 -->
      <el-col :xs="24" :lg="6">
        <el-card shadow="never" class="panel">
          <template #header>消息中间件</template>
          <div class="middleware-body">
            <el-tag :type="mqAvailable ? 'success' : 'info'" size="large">
              {{ mqAvailable ? middleware?.mq?.type || 'RocketMQ' : '未接入' }}
            </el-tag>
            <div class="kv-list">
              <div>
                <span>NameServer</span><b>{{ middleware?.mq?.nameServer || '-' }}</b>
              </div>
              <div>
                <span>生产组</span><b>{{ middleware?.mq?.producerGroup || '-' }}</b>
              </div>
              <div>
                <span>生产者状态</span><b>{{ middleware?.mq?.producerStatus || '-' }}</b>
              </div>
              <div>
                <span>Topic 数</span><b>{{ middleware?.mq?.topics ?? '-' }}</b>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- SkyWalking -->
      <el-col :xs="24" :lg="6">
        <el-card shadow="never" class="panel">
          <template #header>
            <div class="middleware-header">
              <span>SkyWalking</span>
              <el-tag v-if="!tracingAvailable" type="info" size="small">未接入</el-tag>
              <el-tag v-else type="success" size="small">运行中</el-tag>
            </div>
          </template>
          <div class="middleware-body">
            <div v-if="tracingAvailable" class="tracing-stats">
              <div class="stat-item">
                <span class="stat-label">采样率</span>
                <span class="stat-value">{{ ((middleware?.tracing?.samplingRate ?? 0) * 100).toFixed(1) }}%</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">OAP 地址</span>
                <span class="stat-value">{{ middleware?.tracing?.endpoint || '未配置' }}</span>
              </div>
            </div>
            <div v-else class="middleware-placeholder">
              <el-empty description="链路追踪未接入" :image-size="80" />
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- Sentinel 治理 -->
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="panel">
          <template #header>Sentinel 流量治理（熔断 / 限流）</template>
          <div ref="sentinelChartRef" class="chart chart-sm" />
          <div class="gov-counts">
            <el-tag type="warning" size="small">限流拒绝 {{ governance?.security?.rateLimitRejected ?? 0 }}</el-tag>
            <el-tag type="danger" size="small">熔断打开 {{ governance?.security?.circuitBreakerOpened ?? 0 }}</el-tag>
            <el-tag type="info" size="small">IP 封禁 {{ governance?.security?.ipBlocked ?? 0 }}</el-tag>
            <el-tag type="danger" size="small">登录失败 {{ governance?.security?.loginFailed ?? 0 }}</el-tag>
            <el-tag type="info" size="small">XSS {{ governance?.security?.xssIntercepted ?? 0 }}</el-tag>
            <el-tag type="info" size="small">防重放 {{ governance?.security?.antiReplayRejected ?? 0 }}</el-tag>
          </div>
          <el-table :data="sentinelRules" size="small" border max-height="220" class="rule-table">
            <el-table-column prop="resource" label="资源" min-width="180" show-overflow-tooltip />
            <el-table-column prop="grade" label="类型" width="90" />
            <el-table-column prop="count" label="阈值" width="80" />
            <el-table-column label="策略" width="120">
              <template #default="{ row }">{{ row.strategy || row.controlBehavior || '-' }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <!-- 网关流量 -->
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="panel">
          <template #header>
            <div class="panel-header">
              <span>网关 / API 流量</span>
              <el-tag :type="gatewayHealthType" size="small">
                {{ gatewayHealthText }}
              </el-tag>
            </div>
          </template>

          <div class="gateway-metrics">
            <div class="metric-card">
              <div class="metric-label">当前 QPS</div>
              <div class="metric-value">{{ (governance?.gateway?.currentQps ?? 0).toFixed(2) }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">当前 TPS</div>
              <div class="metric-value">{{ (governance?.gateway?.currentTps ?? 0).toFixed(2) }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">峰值 QPS</div>
              <div class="metric-value highlight">{{ (governance?.gateway?.peakQps ?? 0).toFixed(2) }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">成功率</div>
              <div class="metric-value" :class="successRateClass">
                {{ ((governance?.gateway?.successRate ?? 1) * 100).toFixed(2) }}%
              </div>
            </div>
          </div>

          <div class="response-time-section">
            <div class="section-title">响应时间分位数</div>
            <div class="response-metrics">
              <div class="response-item">
                <span class="response-label">P50</span>
                <span class="response-value">{{ formatMs(governance?.gateway?.p50ResponseTime ?? 0) }}</span>
              </div>
              <div class="response-item">
                <span class="response-label">P95</span>
                <span class="response-value warn">{{ formatMs(governance?.gateway?.p95ResponseTime ?? 0) }}</span>
              </div>
              <div class="response-item">
                <span class="response-label">P99</span>
                <span class="response-value danger">{{ formatMs(governance?.gateway?.p99ResponseTime ?? 0) }}</span>
              </div>
              <div class="response-item">
                <span class="response-label">累计请求</span>
                <span class="response-value">{{ governance?.gateway?.totalRequests ?? 0 }}</span>
              </div>
            </div>
          </div>

          <el-table :data="topPaths" size="small" border max-height="240" class="top-paths-table">
            <el-table-column prop="path" label="路径" min-width="180" show-overflow-tooltip />
            <el-table-column prop="method" label="方法" width="80" />
            <el-table-column prop="count" label="请求数" width="90" align="right" />
            <el-table-column prop="errorRate" label="错误率" width="90" align="right">
              <template #default="{ row }">
                <span :class="{ 'error-rate-high': row.errorRate > 0.05 }">
                  {{ (row.errorRate * 100).toFixed(2) }}%
                </span>
              </template>
            </el-table-column>
            <el-table-column label="平均耗时" width="100" align="right">
              <template #default="{ row }">{{ formatMs(row.avgTime) }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <!-- 核心业务 -->
      <el-col :span="24">
        <el-card shadow="never" class="panel">
          <template #header>核心业务监控</template>
          <el-row :gutter="16">
            <el-col v-for="m in businessMetrics" :key="m.key" :xs="12" :sm="6" :md="4">
              <div class="biz-item">
                <div class="biz-value">{{ m.value }}</div>
                <div class="biz-name">{{ m.name }}</div>
              </div>
            </el-col>
          </el-row>
          <div ref="bizChartRef" class="chart chart-sm" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
/**
 * 监控大盘脚本
 * - 轮询 /admin-api/v1/monitor/{overview,system,middleware,governance,business}
 * - 用 ECharts 渲染各板块图表；CPU/网络保留最近 30 个采样点绘制趋势
 * - 各指标接口失败独立回退 null；仅非空响应更新，失败保留旧数据或初始占位，不提供置灰失败态
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useDashboardCharts } from './useDashboardCharts'
import { formatBytes, formatDuration, formatMs, getErrorRateClass, progressColor } from './dashboardFormat'
import { Refresh } from '@element-plus/icons-vue'
import { showError } from '@/utils/request'
import { useAppStore } from '@/stores/app'
import {
  getMonitorBusiness,
  getMonitorGovernance,
  getMonitorMiddleware,
  getMonitorOverview,
  getMonitorSystem,
} from '@/api/monitor'
import type {
  BusinessMetricPoint,
  MonitorBusiness,
  MonitorGovernance,
  MonitorMiddleware,
  MonitorOverview,
  MonitorSystem,
} from '@/types'

/* ==================== 状态 ==================== */

const loading = ref(false)
const autoRefresh = ref(true)
const lastUpdate = ref('-')
const overview = ref<Partial<MonitorOverview>>({})
const system = ref<MonitorSystem | null>(null)
const middleware = ref<MonitorMiddleware | null>(null)
const governance = ref<MonitorGovernance | null>(null)
const business = ref<MonitorBusiness | null>(null)

/** 趋势历史（近 30 点） */
const cpuHistory = reactive<{ time: string; process: number; system: number }[]>([])
const netHistory = reactive<{ time: string; rx: number; tx: number }[]>([])

/** 定时器句柄 */
let timer: ReturnType<typeof setInterval> | null = null

/* ==================== 派生数据 ==================== */

const overviewCards = computed(() => [
  {
    label: '应用状态',
    value: overview.value.status === 'UP' ? '正常' : overview.value.status || '-',
    warn: overview.value.status !== 'UP' && !!overview.value.status,
  },
  { label: '运行时长', value: formatDuration(overview.value.uptimeSeconds) },
  { label: '堆内存', value: `${Math.round((overview.value.heapUsedPercent ?? 0) * 100)}%` },
  { label: 'CPU', value: `${Math.round((overview.value.cpuUsage ?? 0) * 100)}%` },
  { label: '线程数', value: overview.value.threadCount ?? '-' },
  {
    label: '活跃会话',
    value: Number.isNaN(overview.value.activeSessions as number) ? '-' : (overview.value.activeSessions ?? '-'),
  },
])

const mysqlPercent = computed(() => {
  const ratio = middleware.value?.mysql?.activeConnectionRatio ?? 0
  return Math.round(Math.min(1, Math.max(0, ratio)) * 100)
})

const redisHealthy = computed(() => middleware.value?.redis?.available ?? false)

const mqAvailable = computed(() => middleware.value?.mq?.available ?? false)

const tracingAvailable = computed(() => middleware.value?.tracing?.available ?? false)

const sentinelRules = computed(() => [
  ...(governance.value?.sentinel?.flowRules || []),
  ...(governance.value?.sentinel?.degradeRules || []),
])

const topPaths = computed(() => governance.value?.gateway?.topPaths || [])

const businessMetrics = computed<BusinessMetricPoint[]>(() => business.value?.metrics || [])

const gatewayHealthType = computed(() => {
  const successRate = governance.value?.gateway?.successRate ?? 1
  if (successRate >= 0.99) return 'success'
  if (successRate >= 0.95) return 'warning'
  return 'danger'
})

const gatewayHealthText = computed(() => {
  const successRate = governance.value?.gateway?.successRate ?? 1
  if (successRate >= 0.99) return '健康'
  if (successRate >= 0.95) return '警告'
  return '异常'
})

const successRateClass = computed(() => {
  const rate = governance.value?.gateway?.successRate ?? 1
  if (rate >= 0.99) return 'success'
  if (rate >= 0.95) return 'warn'
  return 'danger'
})

const activeNetworks = computed(() => {
  return system.value?.network?.filter((n) => n.available && n.up) || []
})

const {
  memChartRef,
  cpuChartRef,
  threadChartRef,
  diskChartRef,
  netChartRef,
  netQualityChartRef,
  poolChartRef,
  sentinelChartRef,
  bizChartRef,
  renderAll,
  handleChartsResize,
  disposeCharts,
} = useDashboardCharts({
  system,
  governance,
  business,
  cpuHistory,
  netHistory,
  activeNetworks,
})

/* ==================== 数据加载 ==================== */

/**
 * 汇总拉取全部监控数据并刷新图表。
 */
async function loadAll(): Promise<void> {
  loading.value = true
  try {
    const [ov, sys, mid, gov, biz] = await Promise.all([
      getMonitorOverview().catch(() => null),
      getMonitorSystem().catch(() => null),
      getMonitorMiddleware().catch(() => null),
      getMonitorGovernance().catch(() => null),
      getMonitorBusiness().catch(() => null),
    ])
    if (ov) overview.value = ov
    if (sys) system.value = sys
    if (mid) middleware.value = mid
    if (gov) governance.value = gov
    if (biz) business.value = biz

    // 追加趋势采样（CPU / 网络）
    if (sys?.cpu) {
      const time = new Date().toLocaleTimeString('zh-CN', { hour12: false })
      cpuHistory.push({ time, process: sys.cpu.processUsage ?? 0, system: sys.cpu.systemUsage ?? 0 })
      if (cpuHistory.length > 30) cpuHistory.shift()
      const net = (sys.network || []).find((n) => n.available && n.up)
      if (net) {
        netHistory.push({ time, rx: net.rxBytesPerSec, tx: net.txBytesPerSec })
        if (netHistory.length > 30) netHistory.shift()
      }
    }

    renderAll()
    lastUpdate.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  } catch (error) {
    showError(error)
  } finally {
    loading.value = false
  }
}

/* ==================== 生命周期 ==================== */

const appStore = useAppStore()

onMounted(() => {
  loadAll()
  timer = setInterval(() => {
    if (autoRefresh.value) loadAll()
  }, 10000)
  window.addEventListener('resize', handleChartsResize)
})

// 主题切换后按新配色重绘全部图表
watch(
  () => appStore.theme,
  () => renderAll(),
)

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
  window.removeEventListener('resize', handleChartsResize)
  disposeCharts()
})
</script>

<style scoped src="./dashboard.css"></style>
