/**
 * 平台会话内核（FE-045 W2）
 * ------------------------------------------------------------------
 * 登录态、身份与租户会话状态统一经此入口复用既有 `stores/user` 实现。
 * 令牌注入、单飞刷新、401 单次重放与租户头透传仍由请求内核与既有 Store 承担，
 * 本波只收敛入口，不改变任何会话行为。
 */
export { useUserStore } from '@/stores/user'
export type { LoginParams } from '@/stores/user'
