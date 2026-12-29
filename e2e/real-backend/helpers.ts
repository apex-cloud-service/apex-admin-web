import { expect, type APIRequestContext, type APIResponse, type Page } from '@playwright/test'

export const ADMIN_USERNAME = process.env.REAL_E2E_ADMIN_USERNAME || 'admin'
export const ADMIN_PASSWORD = process.env.REAL_E2E_ADMIN_PASSWORD || 'admin123'
export const DEFAULT_TENANT = process.env.REAL_E2E_TENANT_ID || 'default'

export interface LoginSession {
  token: string
  tenantId: string
  headers: Record<string, string>
}

export function uniqueName(prefix: string): string {
  return `e2e_${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`
}

export function authHeaders(token: string, tenantId = DEFAULT_TENANT): Record<string, string> {
  return { Authorization: `Bearer ${token}`, 'X-Tenant-Id': tenantId, Accept: 'application/json' }
}

export async function expectOk<T>(response: APIResponse, label: string): Promise<T> {
  const status = response.status()
  const body = (await response.json().catch(() => null)) as {
    code?: number
    msg?: string
    message?: string
    data?: T
  } | null
  expect(status, `${label}: HTTP ${status} body=${JSON.stringify(body)}`).toBe(200)
  expect(body?.code, `${label}: ${JSON.stringify(body)}`).toBe(0)
  return body?.data as T
}

/** 使用真实认证中心接口登录，仅用于夹具准备与 API 级验收。 */
export async function apiLogin(
  request: APIRequestContext,
  username = ADMIN_USERNAME,
  password = ADMIN_PASSWORD,
): Promise<LoginSession> {
  const response = await request.post('/auth/v1/login', {
    data: { username, password, loginType: 'PASSWORD' },
  })
  expect(response.status(), `apiLogin HTTP ${response.status()}`).toBe(200)
  const body = (await response.json()) as {
    accessToken?: string
    tenantId?: string
    mfaRequired?: boolean
  }
  expect(body.accessToken, 'apiLogin missing accessToken').toBeTruthy()
  const tenantId = body.tenantId || DEFAULT_TENANT
  return { token: body.accessToken as string, tenantId, headers: authHeaders(body.accessToken as string, tenantId) }
}

/** 通过真实登录页完成登录，等待身份/菜单初始化完成。 */
export async function loginViaUi(
  page: Page,
  username = ADMIN_USERNAME,
  password = ADMIN_PASSWORD,
  targetPath = '/dashboard',
): Promise<LoginSession> {
  await page.goto(`/login?redirect=${encodeURIComponent(targetPath)}`)
  await page.locator('img.captcha-img').waitFor({ state: 'visible' })
  await page.getByPlaceholder('请输入账号').fill(username)
  await page.getByPlaceholder('请输入密码').fill(password)
  await page.getByPlaceholder('验证码（点击图片刷新）').fill('1234')
  const menuResponse = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/admin-api/v1/menus' && r.request().method() === 'GET',
  )
  await page.locator('button.login-btn').click()
  const menu = await menuResponse
  expect(menu.status(), 'menus init HTTP status').toBe(200)
  await page.locator('.user-name').waitFor({ state: 'visible' })
  const token = await page.evaluate(() => localStorage.getItem('apex.admin.token') || '')
  expect(token, 'browser session token').toBeTruthy()
  const tenantId = await page.evaluate(() => localStorage.getItem('apex.admin.tenant-id') || '')
  return {
    token,
    tenantId: tenantId || DEFAULT_TENANT,
    headers: authHeaders(token, tenantId || DEFAULT_TENANT),
  }
}

/** 使用真实接口登录得到的会话打开页面（避免每个页面重复走登录 UI）。 */
export async function openWithSession(page: Page, session: LoginSession, path: string): Promise<void> {
  await page.addInitScript(
    ({ token, tenant }) => {
      localStorage.setItem('apex.admin.token', token)
      localStorage.setItem('apex.admin.tenant-id', tenant)
    },
    { token: session.token, tenant: session.tenantId },
  )
  await page.goto(path)
  await page.waitForLoadState('domcontentloaded')
  await page.locator('main').first().waitFor({ state: 'visible' })
}

export async function logoutViaUi(page: Page): Promise<void> {
  const resp = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1/auth/logout' || new URL(r.url()).pathname === '/auth/v1/logout',
  )
  const trigger = page.locator('.el-dropdown').last()
  if (await trigger.isVisible().catch(() => false)) {
    await trigger.hover()
    const logout = page.getByText('退出登录', { exact: false }).first()
    if (await logout.isVisible().catch(() => false)) {
      await logout.click()
      const confirm = page.locator('.el-message-box__btns .el-button--primary')
      if (await confirm.isVisible().catch(() => false)) await confirm.click()
      await resp.catch(() => undefined)
      await expect(page).toHaveURL(/\/login/, { timeout: 10_000 })
      return
    }
  }
  const direct = await page.request.post('/api/v1/auth/logout', { headers: await sessionHeaders(page) })
  expect([200, 204, 401]).toContain(direct.status())
}

export async function sessionHeaders(page: Page): Promise<Record<string, string>> {
  const token = await page.evaluate(() => localStorage.getItem('apex.admin.token') || '')
  const tenant = await page.evaluate(() => localStorage.getItem('apex.admin.tenant-id') || '')
  return authHeaders(token, tenant || DEFAULT_TENANT)
}

export interface PageIssues {
  errors: string[]
  assertClean(): void
}

/** 收集页面运行期异常与 5xx 响应，测试末尾断言为零（负向 4xx 不在此列）。 */
export function trackPageIssues(page: Page): PageIssues {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('response', (response) => {
    if (response.status() >= 500) {
      const url = new URL(response.url())
      if (
        url.pathname.startsWith('/api/') ||
        url.pathname.startsWith('/admin-api/') ||
        url.pathname.startsWith('/auth/') ||
        url.pathname.startsWith('/integration/')
      ) {
        errors.push(`5xx ${response.status()} ${url.pathname}`)
      }
    }
  })
  return {
    errors,
    assertClean() {
      expect(errors, `unexpected page issues: ${errors.join('; ')}`).toEqual([])
    },
  }
}

/** 发起真实后端 GET 并断言 Result.code=0，返回 data。 */
export async function getOk<T>(
  request: APIRequestContext,
  headers: Record<string, string>,
  path: string,
  label = path,
): Promise<T> {
  const response = await request.get(path, { headers })
  return expectOk<T>(response, label)
}

export async function postOk<T>(
  request: APIRequestContext,
  headers: Record<string, string>,
  path: string,
  data?: unknown,
  label = path,
): Promise<T> {
  const response = await request.post(path, { headers, data })
  return expectOk<T>(response, label)
}

export async function putOk<T>(
  request: APIRequestContext,
  headers: Record<string, string>,
  path: string,
  data?: unknown,
  label = path,
): Promise<T> {
  const response = await request.put(path, { headers, data })
  return expectOk<T>(response, label)
}

export async function deleteOk<T>(
  request: APIRequestContext,
  headers: Record<string, string>,
  path: string,
  label = path,
): Promise<T> {
  const response = await request.delete(path, { headers })
  return expectOk<T>(response, label)
}

/** 页面导航后等待主内容渲染，屏蔽路由懒加载短时骨架。 */
export async function gotoApp(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await page.waitForLoadState('domcontentloaded')
  await page.locator('main').first().waitFor({ state: 'visible' })
}
