import { defineConfig, devices } from '@playwright/test'

const baseURL = process.env.REAL_E2E_BASE_URL || 'http://127.0.0.1:5173'

export default defineConfig({
  testDir: './e2e/real-backend',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  outputDir: 'reports/e2e-real/artifacts',
  reporter: [
    ['list'],
    ['junit', { outputFile: 'reports/e2e-real/junit.xml' }],
    ['json', { outputFile: 'reports/e2e-real/results.json' }],
    ['html', { outputFolder: 'reports/e2e-real/html', open: 'never' }],
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
