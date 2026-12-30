/**
 * 平台核心契约类型（FE-045 W1）
 * ------------------------------------------------------------------
 * 跨域/跨仓高频契约的统一入口：登录会话、用户身份、菜单与分页口径。
 * 旧 `@/types` 与 `@/api/*` 路径保持不变，页面可按需迁移到本入口；
 * 字段漂移由 `scripts/governance/check-contracts.mjs` 与 `config/contracts.baseline.json` 校验。
 */
export type { CaptchaVO, LoginResult, LoginUserInfo, MenuNode, UserIdentity } from '@/types'
export type { PageQuery, PageResponse } from '@/types/common'
