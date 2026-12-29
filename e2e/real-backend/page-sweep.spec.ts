import { expect, test } from '@playwright/test'
import { apiLogin, getOk, openWithSession, trackPageIssues } from './helpers'

interface MenuNode {
  path?: string
  name?: string
  component?: string
  menuType?: number
  children?: MenuNode[]
  [key: string]: unknown
}

function collectLeafPaths(nodes: MenuNode[], parent = ''): string[] {
  const result: string[] = []
  for (const node of nodes) {
    if (node.menuType === 2) continue
    const raw = (node.path || '').trim()
    if (!raw || raw.startsWith('http://') || raw.startsWith('https://')) continue
    const full = raw.startsWith('/') ? raw : `${parent}/${raw}`.replace(/\/+/g, '/')
    const children = node.children || []
    if (children.length > 0) {
      result.push(...collectLeafPaths(children, full))
    } else if (node.component) {
      result.push(full)
    }
  }
  return Array.from(new Set(result))
}

test.describe('页面可达性巡检 · 真实后端菜单', () => {
  test('真实菜单树逐页打开无白屏/运行期异常', async ({ page, request }) => {
    test.setTimeout(300_000)
    const session = await apiLogin(request)
    const menuData = await getOk<unknown>(request, session.headers, '/admin-api/v1/menus', 'menus')
    const nodes = Array.isArray(menuData) ? (menuData as MenuNode[]) : (menuData as { list?: MenuNode[] })?.list || []
    const paths = collectLeafPaths(nodes)
    test.info().annotations.push({ type: 'menu-route-count', description: String(paths.length) })
    expect(paths.length, '真实菜单应返回可导航页面').toBeGreaterThan(0)

    const issues = trackPageIssues(page)
    const failures: string[] = []
    await openWithSession(page, session, '/dashboard')
    for (const path of paths) {
      issues.errors.length = 0
      try {
        await page.goto(path)
        await page.locator('.layout-main, main').first().waitFor({ state: 'visible', timeout: 15_000 })
        await page.waitForTimeout(350)
        const url = new URL(page.url())
        if (url.pathname === '/login' || url.pathname === '/403' || url.pathname === '/404') {
          failures.push(`${path} -> 被重定向到 ${url.pathname}`)
        }
        const text = (
          await page
            .locator('.layout-main, main')
            .first()
            .innerText()
            .catch(() => '')
        ).trim()
        if (!text) failures.push(`${path} -> main 内容为空`)
        if (issues.errors.length > 0) failures.push(`${path} -> ${issues.errors.join('; ')}`)
      } catch (error) {
        failures.push(`${path} -> ${(error as Error).message.split('\n')[0]}`)
      }
    }
    expect(failures, `页面巡检失败:\n${failures.join('\n')}`).toEqual([])
  })
})
