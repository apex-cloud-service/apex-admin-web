import { expect, test } from '@playwright/test'
import { gotoApp, loginViaUi, trackPageIssues } from './helpers'

test.describe('真实后端冒烟', () => {
  test('真实登录 → 动态菜单 → 工作台', async ({ page }) => {
    const issues = trackPageIssues(page)
    await loginViaUi(page)
    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.locator('.user-name')).toBeVisible()
    for (const text of ['系统管理', '工作流', '集成中心']) {
      await expect(page.locator('.layout-aside').getByText(text, { exact: false }).first()).toBeVisible()
    }
    await gotoApp(page, '/dashboard')
    await expect(page.locator('.layout-main, main').first()).toContainText(/工作台|总览|待办|快捷/)
    issues.assertClean()
  })
})
