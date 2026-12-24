/**
 * 监控大盘图表渲染 composable
 * ------------------------------------------------------------------
 * 统一管理 ECharts 实例（同一容器复用实例，setOption 增量更新），
 * 负责各监控面板绘制、窗口缩放自适应与卸载销毁。
 */
import { ref, type ComputedRef, type Ref } from 'vue'
import * as echarts from '@/utils/echarts'
import type { MonitorBusiness, MonitorGovernance, MonitorSystem, NetworkUsage } from '@/types'
import { formatBytes } from './dashboardFormat'

/** 大盘图表所需的数据源与趋势历史 */
export interface DashboardChartSources {
  /** 系统资源监控数据 */
  system: Ref<MonitorSystem | null>
  /** 治理与安全监控数据 */
  governance: Ref<MonitorGovernance | null>
  /** 业务监控数据 */
  business: Ref<MonitorBusiness | null>
  /** CPU 趋势采样（近 30 点） */
  cpuHistory: { time: string; process: number; system: number }[]
  /** 网络趋势采样（近 30 点） */
  netHistory: { time: string; rx: number; tx: number }[]
  /** 当前活跃网络接口 */
  activeNetworks: ComputedRef<NetworkUsage[]>
}

/**
 * 创建监控大盘图表控制器。
 *
 * @param sources 图表数据源与趋势历史（响应式引用）
 * @returns 图表容器引用、渲染/自适应/销毁方法
 */
export function useDashboardCharts(sources: DashboardChartSources) {
  const memChartRef = ref<HTMLElement>()
  const cpuChartRef = ref<HTMLElement>()
  const threadChartRef = ref<HTMLElement>()
  const diskChartRef = ref<HTMLElement>()
  const netChartRef = ref<HTMLElement>()
  const netQualityChartRef = ref<HTMLElement>()
  const poolChartRef = ref<HTMLElement>()
  const sentinelChartRef = ref<HTMLElement>()
  const bizChartRef = ref<HTMLElement>()
  const charts: echarts.ECharts[] = []
  /** 容器 → 实例缓存（复用实例，避免每轮刷新销毁重建） */
  const chartInstances = new Map<HTMLElement, echarts.ECharts>()

  /** 获取或创建实例（同一容器复用同一实例，setOption 增量更新） */
  function initChart(el: HTMLElement): echarts.ECharts {
    const existing = chartInstances.get(el)
    if (existing && !existing.isDisposed()) return existing
    if (existing) {
      const index = charts.indexOf(existing)
      if (index >= 0) charts.splice(index, 1)
    }
    const chart = echarts.init(el)
    chartInstances.set(el, chart)
    charts.push(chart)
    return chart
  }

  /** 折线图通用配色 */
  function axisColor(): string {
    return document.documentElement.classList.contains('dark') ? '#a3a6ad' : '#606266'
  }

  /** 渲染 JVM 内存图 */
  function renderMemChart(): void {
    if (!memChartRef.value) return
    const s = sources.system.value?.jvm
    const chart = initChart(memChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'item' },
      series: [
        {
          type: 'gauge',
          startAngle: 210,
          endAngle: -30,
          min: 0,
          max: 100,
          radius: '95%',
          progress: { show: true, width: 14 },
          axisLine: { lineStyle: { width: 14 } },
          pointer: { show: false },
          axisTick: { show: false },
          splitLine: { length: 8 },
          axisLabel: { show: false },
          detail: { formatter: '{value}%', fontSize: 20, color: axisColor() },
          data: [{ value: Math.round((s?.heapUsedPercent ?? 0) * 100), name: '堆内存' }],
          title: { show: true, color: axisColor(), fontSize: 12 },
        },
      ],
    })
  }

  /** 渲染 CPU 趋势图 */
  function renderCpuChart(): void {
    if (!cpuChartRef.value) return
    const chart = initChart(cpuChartRef.value)
    const color = axisColor()
    chart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['进程 CPU', '系统 CPU'], textStyle: { color } },
      grid: { left: 40, right: 16, top: 30, bottom: 24 },
      xAxis: { type: 'category', data: sources.cpuHistory.map((p) => p.time), axisLine: { lineStyle: { color } } },
      yAxis: {
        type: 'value',
        max: 100,
        axisLabel: { formatter: '{value}%' },
        axisLine: { lineStyle: { color } },
      },
      series: [
        {
          name: '进程 CPU',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: sources.cpuHistory.map((p) => Math.round(p.process * 100)),
          areaStyle: { opacity: 0.12 },
        },
        {
          name: '系统 CPU',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: sources.cpuHistory.map((p) => Math.round(p.system * 100)),
        },
      ],
    })
  }

  /** 渲染线程图 */
  function renderThreadChart(): void {
    if (!threadChartRef.value) return
    const t = sources.system.value?.threads
    const color = axisColor()
    const chart = initChart(threadChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'item' },
      legend: { textStyle: { color } },
      xAxis: { type: 'category', data: ['存活', '峰值', '守护'], axisLine: { lineStyle: { color } } },
      yAxis: { type: 'value', axisLine: { lineStyle: { color } } },
      series: [
        {
          type: 'bar',
          barWidth: '42%',
          itemStyle: { color: '#409eff' },
          data: [
            { value: t?.live ?? 0, name: '存活' },
            { value: t?.peak ?? 0, name: '峰值' },
            { value: t?.daemon ?? 0, name: '守护' },
          ],
        },
      ],
    })
  }

  /** 渲染磁盘图 */
  function renderDiskChart(): void {
    if (!diskChartRef.value) return
    const disks = sources.system.value?.disk || []
    const color = axisColor()
    const chart = initChart(diskChartRef.value)
    chart.setOption({
      tooltip: {
        trigger: 'axis',
        formatter: (params: unknown) => {
          const arr = params as { name: string; value: number; seriesName: string }[]
          return arr.map((p) => `${p.name} · ${p.seriesName}：${formatBytes(p.value)}`).join('<br/>')
        },
      },
      legend: { textStyle: { color } },
      grid: { left: 50, right: 16, top: 30, bottom: 40 },
      xAxis: {
        type: 'category',
        data: disks.map((d) => d.mount),
        axisLabel: { rotate: 30, color },
        axisLine: { lineStyle: { color } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { formatter: (v: number) => formatBytes(v) },
        axisLine: { lineStyle: { color } },
      },
      series: [
        {
          name: '已用',
          type: 'bar',
          stack: 'disk',
          itemStyle: { color: '#e6a23c' },
          data: disks.map((d) => d.total - d.free),
        },
        { name: '可用', type: 'bar', stack: 'disk', itemStyle: { color: '#67c23a' }, data: disks.map((d) => d.usable) },
      ],
    })
  }

  /** 渲染网络趋势图 */
  function renderNetChart(): void {
    if (!netChartRef.value) return
    const chart = initChart(netChartRef.value)
    const color = axisColor()
    chart.setOption({
      tooltip: {
        trigger: 'axis',
        valueFormatter: (v: unknown) => formatBytes(v as number) + '/s',
      },
      legend: { data: ['接收', '发送'], textStyle: { color } },
      grid: { left: 50, right: 16, top: 30, bottom: 24 },
      xAxis: { type: 'category', data: sources.netHistory.map((p) => p.time), axisLine: { lineStyle: { color } } },
      yAxis: {
        type: 'value',
        axisLabel: { formatter: (v: number) => formatBytes(v) },
        axisLine: { lineStyle: { color } },
      },
      series: [
        {
          name: '接收',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: sources.netHistory.map((p) => p.rx),
          areaStyle: { opacity: 0.12 },
        },
        { name: '发送', type: 'line', smooth: true, showSymbol: false, data: sources.netHistory.map((p) => p.tx) },
      ],
    })
  }

  /** 渲染阻塞 IO 线程池图 */
  function renderPoolChart(): void {
    if (!poolChartRef.value) return
    const pools = sources.system.value?.blockingIo || {}
    const names = Object.keys(pools)
    const color = axisColor()
    const chart = initChart(poolChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 16, top: 20, bottom: 24 },
      xAxis: { type: 'category', data: names, axisLine: { lineStyle: { color } } },
      yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' }, axisLine: { lineStyle: { color } } },
      series: [
        {
          type: 'bar',
          barWidth: '40%',
          data: names.map((n) => Math.round((pools[n]?.saturation ?? 0) * 100)),
          itemStyle: { color: '#409eff' },
        },
      ],
    })
  }

  /** 渲染 Sentinel 治理图 */
  function renderSentinelChart(): void {
    if (!sentinelChartRef.value) return
    const sec = sources.governance.value?.security
    const color = axisColor()
    const chart = initChart(sentinelChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 16, top: 20, bottom: 24 },
      xAxis: {
        type: 'category',
        data: ['限流拒绝', '熔断打开', 'IP封禁', '登录失败', 'XSS', '防重放', '幂等拒绝'],
        axisLabel: { rotate: 20, color },
        axisLine: { lineStyle: { color } },
      },
      yAxis: { type: 'value', axisLine: { lineStyle: { color } } },
      series: [
        {
          type: 'bar',
          barWidth: '40%',
          data: [
            sec?.rateLimitRejected ?? 0,
            sec?.circuitBreakerOpened ?? 0,
            sec?.ipBlocked ?? 0,
            sec?.loginFailed ?? 0,
            sec?.xssIntercepted ?? 0,
            sec?.antiReplayRejected ?? 0,
            sec?.repeatSubmitRejected ?? 0,
          ],
          itemStyle: { color: '#f56c6c' },
        },
      ],
    })
  }

  /** 渲染核心业务趋势图 */
  function renderBizChart(): void {
    if (!bizChartRef.value) return
    const trends = (sources.business.value?.trends || []).filter((t) => t.points.length > 0)
    const color = axisColor()
    const chart = initChart(bizChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: trends.map((t) => t.name), textStyle: { color } },
      grid: { left: 40, right: 16, top: 30, bottom: 24 },
      xAxis: { type: 'category', data: trends[0]?.points.map((p) => p.time) || [], axisLine: { lineStyle: { color } } },
      yAxis: { type: 'value', axisLine: { lineStyle: { color } } },
      series: trends.map((t) => ({
        name: t.name,
        type: 'line',
        smooth: true,
        showSymbol: false,
        data: t.points.map((p) => p.value),
      })),
    })
  }

  /** 渲染网络质量图表 */
  function renderNetQualityChart(): void {
    if (!netQualityChartRef.value || !sources.activeNetworks.value.length) return
    const chart = initChart(netQualityChartRef.value)

    const names = sources.activeNetworks.value.map((n) => n.name)
    const errorRates = sources.activeNetworks.value.map((n) => (n.errorRate * 100).toFixed(3))
    const bandwidthUtils = sources.activeNetworks.value.map((n) => (n.bandwidthUtilization * 100).toFixed(2))

    chart.setOption({
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      legend: {
        data: ['错误率 (%)', '带宽利用率 (%)'],
        textStyle: { color: axisColor() },
      },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: names,
        axisLabel: { color: axisColor() },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          formatter: '{value}%',
          color: axisColor(),
        },
      },
      series: [
        {
          name: '错误率 (%)',
          type: 'bar',
          data: errorRates,
          itemStyle: { color: '#f56c6c' },
        },
        {
          name: '带宽利用率 (%)',
          type: 'bar',
          data: bandwidthUtils,
          itemStyle: { color: '#409eff' },
        },
      ],
    })
  }

  /** 渲染全部图表（实例复用，仅 setOption 增量更新） */
  function renderAll(): void {
    renderMemChart()
    renderCpuChart()
    renderThreadChart()
    renderDiskChart()
    renderNetChart()
    renderNetQualityChart()
    renderPoolChart()
    renderSentinelChart()
    renderBizChart()
  }

  /** 窗口尺寸变化时统一自适应 */
  function handleChartsResize(): void {
    charts.forEach((c) => {
      if (!c.isDisposed()) c.resize()
    })
  }

  /** 销毁全部图表实例并清理缓存 */
  function disposeCharts(): void {
    charts.forEach((c) => {
      if (!c.isDisposed()) c.dispose()
    })
    charts.length = 0
    chartInstances.clear()
  }

  return {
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
  }
}
