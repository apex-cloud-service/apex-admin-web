/**
 * 前端统一日志门面。
 *
 * <p>约束：
 * - debug/info 仅在开发环境输出（`import.meta.env.DEV`），生产构建静默；
 * - warn/error 始终输出，用于错误边界、未捕获异常与关键降级告警；
 * - 业务代码禁止直接使用 `console.*`，统一通过本模块输出（ESLint `no-console` 守护）。</p>
 */
const PREFIX = '[apex-admin-web]'

const isDev = typeof import.meta !== 'undefined' && Boolean(import.meta.env?.DEV)

/** 统一日志门面实例（debug/info 仅开发环境，warn/error 始终输出） */
export const logger = {
  /** 调试日志，仅开发环境输出 */
  debug(...args: unknown[]): void {
    if (isDev) {
      console.debug(PREFIX, ...args)
    }
  },
  /** 信息日志，仅开发环境输出 */
  info(...args: unknown[]): void {
    if (isDev) {
      console.info(PREFIX, ...args)
    }
  },
  /** 告警日志，所有环境输出 */
  warn(...args: unknown[]): void {
    console.warn(PREFIX, ...args)
  },
  /** 错误日志，所有环境输出 */
  error(...args: unknown[]): void {
    console.error(PREFIX, ...args)
  },
}
