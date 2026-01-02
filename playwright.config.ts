/**
 * Playwright configuration for E2E and VRT tests
 */

import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  tsconfig: './tsconfig.e2e.json',
  testMatch: [
    '**/*.spec.ts',
    '**/*.e2e.ts',
    '**/*.test.ts',
  ],
  timeout: 60000, // 60 seconds for E2E tests
  expect: {
    timeout: 10000,
  },
  fullyParallel: false, // Run tests sequentially for Electron
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1, // Single worker for Electron
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
    ['list'],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15000,
    navigationTimeout: 30000,
  },
  projects: [
    {
      name: 'electron',
      use: {
        // Electron-specific configuration
        launchOptions: {
          args: ['--disable-gpu', '--disable-software-rasterizer'],
        },
      },
    },
    // For VRT, we can also test against browsers
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  outputDir: 'playwright-report',
})
