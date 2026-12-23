import { expect, test } from '@playwright/test'
import { loginViaForm, mockBackend, ok } from './helpers'

test('认证配置 OAuth2 页签仅提示迁移，不再请求已退役端点', async ({ page }) => {
  await mockBackend(page, {
    menus: [
      {
        id: 85,
        parentId: 0,
        menuName: '认证配置',
        menuType: 1,
        path: '/system/auth',
        component: 'system/auth/index',
        visible: 1,
        status: 1,
      },
    ],
  })
  const retired: string[] = []
  // 兜底路由已覆盖全部后端前缀；这里只记录是否真的打到退役端点。
  await page.route(/\/admin-api\/v1\/(auth\/config\/)?oauth2\/clients/, (route) => {
    retired.push(route.request().url())
    return route.fulfill({ contentType: 'application/json', body: ok([]) })
  })

  await loginViaForm(page)
  await page.goto('/system/auth')
  await page.getByRole('tab', { name: 'OAuth2配置' }).click()

  await expect(page.getByText('OAuth2 客户端已统一由认证中心管理')).toBeVisible()
  await expect(page.getByText('平台治理 - 开放应用')).toBeVisible()
  await expect(page.getByRole('button', { name: '新增客户端' })).toHaveCount(0)
  expect(retired).toEqual([])
})
