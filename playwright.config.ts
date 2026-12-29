/**
 * Playwright E2E 配置
 * ------------------------------------------------------------------
 * 集成测试（真实浏览器）：webServer 起 Vite 开发服务器，
 * 后端接口在用例内经 page.route 打桩，不依赖真实后端。
 * 运行前须执行 `npx playwright install chromium firefox webkit` 安装浏览器。
 */
import { defineConfig, devices } from '@playwright/test'

const host = '127.0.0.1'
const port = 5173
const baseURL = `http://${host}:${port}`
const usePreview = process.env.PLAYWRIGHT_USE_PREVIEW === '1'
const noProxy = [process.env.no_proxy, process.env.NO_PROXY, host, 'localhost'].filter(Boolean).join(',')
process.env.no_proxy = noProxy
process.env.NO_PROXY = noProxy

export default defineConfig({
  testDir: './e2e',
  testIgnore: ['**/real-backend/**'],
  timeout: 60_000,
  fullyParallel: true,
  // 并行下首个用例需冷启动 Vite + 首屏，5s 默认断言超时偏紧；统一放宽并允许一次重试
  expect: { timeout: 15_000 },
  retries: 1,
  forbidOnly: !!process.env.CI,
  reporter: [['junit', { outputFile: 'reports/e2e/e2e-results.xml' }], ['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // Firefox 冒烟：覆盖登录与动态菜单两条核心链路，全量用例仍以 Chromium 为准
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      testMatch: /(auth|pro-page)\.spec\.ts$/,
    },
    {
      // WebKit 冒烟：与 Firefox 同一组核心链路，覆盖 Safari/WebKit 引擎兼容性
      name: 'webkit',
      fullyParallel: false,
      use: { ...devices['Desktop Safari'] },
      testMatch: /(auth|pro-page)\.spec\.ts$/,
    },
  ],
  webServer: {
    command: `${usePreview ? 'npm exec vite -- preview' : 'npm run dev --'} --host ${host} --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !usePreview && !process.env.CI,
    timeout: 120_000,
  },
})
