import { expect, test } from '@playwright/test'
import { apiLogin, getOk, trackPageIssues } from './helpers'

test.describe('工作台与监控 · 真实后端', () => {
  test('工作台聚合接口真实返回', async ({ request }) => {
    const session = await apiLogin(request)
    const overview = await getOk<Record<string, unknown>>(request, session.headers, '/api/v2/overview', 'overview')
    expect(overview).toBeTruthy()
    await getOk<unknown>(request, session.headers, '/api/v1/notifications/inbox?page=1&size=10', 'notification inbox')
    await getOk<unknown>(request, session.headers, '/api/v1/notifications/unread-count', 'notification unread')
  })

  test('监控大盘、登录日志、审计日志、在线用户与调用日志', async ({ request }) => {
    const session = await apiLogin(request)
    for (const path of [
      '/admin-api/v1/monitor/overview',
      '/admin-api/v1/monitor/system',
      '/admin-api/v1/monitor/middleware',
      '/admin-api/v1/monitor/governance',
      '/admin-api/v1/monitor/business',
      '/admin-api/v1/login-logs?page=1&size=10',
      '/admin-api/v1/audit-logs?page=1&size=10',
      '/admin-api/v1/api-call-logs?page=1&size=10',
      '/admin-api/v1/online-users?page=1&size=10',
      '/api/v2/operations/health-report',
      '/api/v2/operations/health-trend?days=7',
      '/api/v2/operations/tenant-health-summary',
    ]) {
      await getOk<unknown>(request, session.headers, path, path)
    }
  })

  test('工作台与监控页面渲染无运行期异常', async ({ page, request }) => {
    const session = await apiLogin(request)
    const issues = trackPageIssues(page)
    await page.addInitScript(
      ({ token, tenant }) => {
        localStorage.setItem('apex.admin.token', token)
        localStorage.setItem('apex.admin.tenant-id', tenant)
      },
      { token: session.token, tenant: session.tenantId },
    )
    for (const path of [
      '/dashboard',
      '/monitor/dashboard',
      '/monitor/login-log',
      '/monitor/online',
      '/monitor/audit-log',
    ]) {
      await page.goto(path)
      await page.locator('.layout-main, main').first().waitFor({ state: 'visible' })
      await expect(page.locator('.layout-main, main').first()).not.toBeEmpty()
    }
    issues.assertClean()
  })
})
