/**
 * 组织架构展示格式化工具
 * ------------------------------------------------------------------
 * 平台名/同步状态标签/时间展示等纯函数，供组织架构页面与 composable 复用。
 */
import { PLATFORM_NAMES } from '@/api/office-platform'

/** 平台标识 → 中文名称（未知标识原样展示） */
export function platformName(platform?: string): string {
  if (!platform) return '-'
  return PLATFORM_NAMES[platform as keyof typeof PLATFORM_NAMES] || platform
}

/** 同步状态 → 标签样式 */
export function syncStatusTagType(status?: string): 'info' | 'success' | 'warning' | 'danger' {
  switch (status) {
    case 'SUCCESS':
      return 'success'
    case 'FAILED':
      return 'danger'
    case 'RUNNING':
      return 'warning'
    default:
      return 'info'
  }
}

/** 时间戳 → 本地化展示 */
export function formatTime(time?: string): string {
  if (!time) return '-'
  return new Date(time).toLocaleString('zh-CN')
}
