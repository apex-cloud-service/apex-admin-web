import { expect, test } from '@playwright/test'
import { ADMIN_PASSWORD, ADMIN_USERNAME, apiLogin, expectOk, getOk, loginViaUi, trackPageIssues } from './helpers'

test.describe('认证与会话 · 真实后端', () => {
  test('真实登录页登录、菜单与权限加载、退出登录', async ({ page }) => {
    const issues = trackPageIssues(page)
    await loginViaUi(page)
    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.locator('.user-name')).toBeVisible()
    await page.locator('.el-dropdown').last().hover()
    const logout = page.getByText('退出登录', { exact: false }).first()
    await expect(logout).toBeVisible()
    await logout.click()
    await page.locator('.el-message-box__btns .el-button--primary').click()
    await expect(page).toHaveURL(/\/login/, { timeout: 15_000 })
    issues.assertClean()
  })

  test('错误密码不会建立会话', async ({ page }) => {
    await page.goto('/login')
    await page.locator('img.captcha-img').waitFor()
    await page.getByPlaceholder('请输入账号').fill(ADMIN_USERNAME)
    await page.getByPlaceholder('请输入密码').fill(`${ADMIN_PASSWORD}_wrong`)
    await page.getByPlaceholder('验证码（点击图片刷新）').fill('1234')
    const loginResp = page.waitForResponse((r) => new URL(r.url()).pathname === '/auth/v1/login')
    await page.locator('button.login-btn').click()
    const resp = await loginResp
    // 认证中心错误响应沿用协议文本（非统一 Result 包装）
    expect(resp.status(), 'wrong password HTTP status').not.toBe(200)
    const text = await resp.text()
    expect(text).toContain('错误')
    await expect(page).toHaveURL(/\/login/)
    expect(await page.evaluate(() => localStorage.getItem('apex.admin.token'))).toBeFalsy()
  })

  test('真实认证接口登录、用户信息、权限与刷新令牌', async ({ request }) => {
    const session = await apiLogin(request, ADMIN_USERNAME, ADMIN_PASSWORD)
    const info = await getOk<{ userId?: string; username?: string; roles?: unknown[] }>(
      request,
      session.headers,
      '/api/v1/user/info',
      'user info',
    )
    expect(JSON.stringify(info)).toContain(ADMIN_USERNAME)
    await getOk<unknown>(request, session.headers, '/api/v1/auth/roles/my', 'my roles')
    await getOk<unknown>(request, session.headers, '/api/v1/auth/permissions/my', 'my permissions')
    await getOk<unknown>(request, session.headers, '/admin-api/v1/menus', 'menus')
    // request 上下文保留登录下发的 HttpOnly 刷新 Cookie，验证真实刷新端点
    const refreshResponse = await request.post('/auth/v1/refresh', { data: {} })
    expect(refreshResponse.status(), 'refresh HTTP').toBe(200)
    const refreshed = (await refreshResponse.json()) as { accessToken?: string }
    expect(refreshed.accessToken, 'refreshed accessToken').toBeTruthy()
    const bad = await request.get('/admin-api/v1/users', { headers: { Authorization: 'Bearer invalid' } })
    expect([401, 403]).toContain(bad.status())
  })

  test('当前用户工作台与个人中心页面可打开', async ({ page, request }) => {
    const session = await apiLogin(request)
    const issues = trackPageIssues(page)
    await page.addInitScript(
      ({ token, tenant }) => {
        localStorage.setItem('apex.admin.token', token)
        localStorage.setItem('apex.admin.tenant-id', tenant)
      },
      { token: session.token, tenant: session.tenantId },
    )
    await page.goto('/profile')
    await page.locator('.layout-main, main').first().waitFor()
    await expect(page.locator('.layout-main, main').first()).not.toBeEmpty()
    issues.assertClean()
  })
})
