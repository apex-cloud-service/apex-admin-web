import { expect, test } from '@playwright/test'
import { loginViaForm, mockBackend, ok } from './helpers'

test.use({ timezoneId: 'Asia/Shanghai' })

test('运行时日志兼容新旧日期字段，列表和详情保留本地时间', async ({ page }) => {
  await mockBackend(page, {
    menus: [
      {
        id: 84,
        parentId: 0,
        menuName: '运行时日志',
        menuType: 1,
        path: '/monitor/runtime-log',
        component: 'monitor/runtime-log/index',
        visible: 1,
        status: 1,
      },
    ],
  })
  await page.route(/\/admin-api\/v1\/logs\/runtime(?:\?|$)/, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: ok([
        {
          datetime: '2026-12-01T00:00:00.123',
          timestamp: '2026-11-30 16:00:00.123',
          level: 'INFO',
          message: 'new-format',
        },
        { timestamp: '2026-11-30 23:59:59.999', level: 'INFO', message: 'old-format' },
      ]),
    }),
  )
  await page.route(/\/admin-api\/v1\/logs\/runtime\/count(?:\?|$)/, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: ok(2),
    }),
  )

  await loginViaForm(page)
  const query = page.waitForRequest(/\/admin-api\/v1\/logs\/runtime\?/)
  await page.goto('/monitor/runtime-log')
  expect(new URL((await query).url()).searchParams.get('startTime')).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
  const row = page.getByRole('row').filter({ hasText: 'new-format' })
  await expect(row).toContainText('2026-12-01 00:00:00.123')
  await expect(page.getByRole('row').filter({ hasText: 'old-format' })).toContainText('2026-11-30 23:59:59.999')
  await row.getByRole('button', { name: '详情' }).click()
  await expect(page.getByRole('dialog')).toContainText('2026-12-01 00:00:00.123')
})
