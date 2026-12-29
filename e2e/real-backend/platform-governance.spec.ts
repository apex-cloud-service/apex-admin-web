import { expect, test } from '@playwright/test'
import { apiLogin, getOk } from './helpers'

test.describe('平台治理 · 真实后端', () => {
  test('租户、套餐、能力目录、开放应用、认证配置与脱敏接口真实可达', async ({ request }) => {
    const session = await apiLogin(request)
    const paths: Array<[string, string]> = [
      ['/api/v2/platform/tenants?pageNum=1&pageSize=10', 'tenants'],
      ['/api/v2/tenant-packages', 'tenant packages'],
      ['/api/v2/capabilities', 'capabilities'],
      ['/api/v2/capabilities/subscribed', 'subscribed capabilities'],
      ['/api/v1/open-apps', 'open apps'],
      ['/api/v1/open-apps/scopes', 'open app scopes'],
      ['/admin-api/v1/auth/config/jwt', 'auth jwt config'],
      ['/admin-api/v1/auth/config/login-logs', 'auth login policy'],
      ['/admin-api/v1/auth/config/security', 'security config'],
      ['/admin-api/v1/auth/config/session', 'session config'],
      ['/admin-api/v1/sso/providers', 'sso providers'],
      ['/admin-api/v1/sso/sessions', 'sso sessions'],
      ['/api/v1/masking/rules', 'masking rules'],
      ['/admin-api/v1/office/apps', 'office apps'],
      ['/admin-api/v1/office/bindings/page?platform=FEISHU&page=1&size=10', 'office bindings'],
      ['/api/v2/office/notify/templates?pageNum=1&pageSize=10', 'notify templates'],
      ['/api/v2/office/sync/tasks?pageNum=1&pageSize=10', 'sync tasks'],
    ]
    for (const [path, label] of paths) {
      const data = await getOk<unknown>(request, session.headers, path, label)
      expect(data, label).toBeDefined()
    }
    const capabilities = await getOk<Array<{ code?: string }>>(
      request,
      session.headers,
      '/api/v2/capabilities',
      'capabilities for usage',
    )
    const capabilityCode = capabilities.find((c) => c.code)?.code || 'system:user:manage'
    await getOk<unknown>(
      request,
      session.headers,
      `/api/v2/capability-usage?capability=${encodeURIComponent(capabilityCode)}&pageNum=1&pageSize=10`,
      'capability usage',
    )
  })
})
