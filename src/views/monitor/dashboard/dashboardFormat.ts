/**
 * 监控大盘格式化与样式工具
 * ------------------------------------------------------------------
 * 集中字节/时长/进度颜色与错误率分级等纯函数，供页面与图表 composable 复用。
 */

/** 字节格式化 */
export function formatBytes(bytes?: number): string {
  if (bytes === undefined || Number.isNaN(bytes)) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

/** 毫秒格式化 */
export function formatMs(ms?: number): string {
  if (ms === undefined || Number.isNaN(ms)) return '-'
  if (ms < 1000) return `${ms.toFixed(1)} ms`
  return `${(ms / 1000).toFixed(2)} s`
}

/** 秒 → 可读时长 */
export function formatDuration(seconds?: number): string {
  if (seconds === undefined || Number.isNaN(seconds)) return '-'
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return d > 0 ? `${d}天${h}时` : h > 0 ? `${h}时${m}分` : `${m}分${Math.floor(seconds % 60)}秒`
}

/** 进度条颜色 */
export function progressColor(percent: number): string {
  if (percent < 60) return '#67c23a'
  if (percent < 85) return '#e6a23c'
  return '#f56c6c'
}

/** 错误率 → 样式分级（>1% danger，>0.1% warn，其余 success） */
export function getErrorRateClass(errorRate: number): string {
  if (errorRate > 0.01) return 'danger'
  if (errorRate > 0.001) return 'warn'
  return 'success'
}
