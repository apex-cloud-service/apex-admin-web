import { test } from '@playwright/test'

// 需要外部凭据或未在默认隔离栈启动的中间件/第三方系统的链路。
// 未配置环境时以 skip 显式记录为 BLOCKED，不记为通过。
test.describe('外部依赖门控链路', () => {
  test('Keycloak SSO 联合登录回调', async () => {
    test.skip(!process.env.REAL_E2E_KEYCLOAK_READY, 'BLOCKED: 隔离栈未启用 Keycloak profile 或缺少可用 realm')
  })

  test('真实 LLM 流式问答', async () => {
    test.skip(!process.env.REAL_E2E_LLM_READY, 'BLOCKED: 未配置可用 LLM API Key/endpoint')
  })

  test('EMQX MQTT 设备接入与命令回执', async () => {
    test.skip(!process.env.REAL_E2E_EMQX_READY, 'BLOCKED: 隔离栈未启用 EMQX 或 MQTT 设备模拟器')
  })

  test('云对象存储后端上传下载', async () => {
    test.skip(!process.env.REAL_E2E_CLOUD_STORAGE_READY, 'BLOCKED: 缺少云对象存储凭据')
  })

  test('短信/邮件验证码与外部办公平台同步', async () => {
    test.skip(!process.env.REAL_E2E_EXTERNAL_MSG_READY, 'BLOCKED: 缺少短信/邮件/外部办公平台真实凭据')
  })
})
