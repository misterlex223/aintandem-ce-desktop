/**
 * Playwright configuration for Visual Regression Testing
 * Optimized for screenshot comparison and visual consistency
 */

import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e/vrt',
  tsconfig: './tsconfig.e2e.json',
  testMatch: [
    '**/*.spec.ts',
    '**/*.vrt.ts',
  ],
  timeout: 30000, // 30 seconds for VRT
  expect: {
    timeout: 5000,
  },
  fullyParallel: false, // Run sequentially for consistent screenshots
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1, // Single worker for consistency
  reporter: [
    ['html', { outputFolder: 'playwright-report/vrt' }],
    ['json', { outputFile: 'playwright-report/vrt-results.json' }],
    ['list'],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 10000,
    navigationTimeout: 30000,
    // VRT-specific settings
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    bypassCSP: true,
  },
  projects: [
    {
      name: 'chromium-vrt',
      use: {
        ...devices['Desktop Chrome'],
        // Screenshot settings for VRT
        screenshot: 'only-on-failure',
        fullPageScreenshot: true,
      },
    },
    // Cross-platform VRT (optional - for different OS testing)
    // {
    //   name: 'firefox-vrt',
    //   use: { ...devices['Desktop Firefox'] },
    // },
  ],
  outputDir: 'playwright-report',
})
