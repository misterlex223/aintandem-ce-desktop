/**
 * E2E Test Helpers for Electron Application
 * Provides helper functions for testing Electron-specific functionality
 */

import type { Page, BrowserContext } from 'playwright'

export interface ElectronApp {
  page: Page
  firstWindow: Page
  close: () => Promise<void>
}

/**
 * Launch Electron app for E2E testing
 * This is a simplified version for testing with web context
 */
export async function launchElectronApp(context: BrowserContext): Promise<ElectronApp> {
  // For web-based E2E testing, we'll use the dev server
  const page = await context.newPage()

  // Set viewport size
  await page.setViewportSize({ width: 1280, height: 720 })

  return {
    page,
    firstWindow: page,
    close: async () => {
      await page.close()
    }
  }
}

/**
 * Navigate to a specific route in the app
 */
export async function navigateToRoute(page: Page, route: string): Promise<void> {
  const url = `http://localhost:5173#${route}`
  await page.goto(url)
  await page.waitForLoadState('networkidle')
}

/**
 * Wait for the app to be ready
 */
export async function waitForAppReady(page: Page): Promise<void> {
  // Wait for the app container to be visible
  await page.waitForSelector('#root, [data-testid="app-container"]', { timeout: 10000 })
}

/**
 * Wait for a service to reach a specific state
 */
export async function waitForServiceState(
  page: Page,
  serviceName: string,
  state: 'running' | 'stopped' | 'starting' | 'stopping',
  timeout: number = 30000
): Promise<void> {
  const selector = `[data-service-name="${serviceName}"][data-service-state="${state}"]`
  await page.waitForSelector(selector, { timeout })
}

/**
 * Click a button with retry logic
 */
export async function clickButton(page: Page, text: string | RegExp, timeout: number = 5000): Promise<void> {
  await page.waitForLoadState('networkidle')

  const button = page.getByRole('button', { name: text }).or(
    page.locator(`button`).filter({ hasText: text })
  )

  await button.waitFor({ state: 'visible', timeout })
  await button.click()
}

/**
 * Fill a form field by label
 */
export async function fillByLabel(page: Page, label: string, value: string): Promise<void> {
  const field = page.getByLabel(label)
  await field.waitFor({ state: 'visible' })
  await field.fill(value)
}

/**
 * Get service status from the UI
 */
export async function getServiceStatus(page: Page, serviceName: string): Promise<string> {
  const statusElement = page.locator(`[data-service-name="${serviceName}"] [data-service-state]`)
  await statusElement.waitFor({ state: 'attached' })
  return await statusElement.getAttribute('data-service-state') || 'unknown'
}

/**
 * Check if a service is healthy
 */
export async function isServiceHealthy(page: Page, serviceName: string): Promise<boolean> {
  const healthElement = page.locator(`[data-service-name="${serviceName}"] [data-service-healthy]`)
  const healthy = await healthElement.getAttribute('data-service-healthy')
  return healthy === 'true'
}

/**
 * Get all containers from the UI
 */
export async function getContainers(page: Page): Promise<Array<{
  name: string
  state: string
  id: string
}>> {
  await page.waitForSelector('[data-testid="container-list"]', { timeout: 10000 })

  const containerRows = await page.locator('[data-testid="container-row"]').all()
  const containers: Array<{ name: string; state: string; id: string }> = []

  for (const row of containerRows) {
    const name = await row.locator('[data-container-name]').textContent() || ''
    const state = await row.locator('[data-container-state]').getAttribute('data-container-state') || ''
    const id = await row.locator('[data-container-id]').textContent() || ''
    containers.push({ name: name.trim(), state, id: id.trim() })
  }

  return containers
}

/**
 * Wait for notification/toast message
 */
export async function waitForNotification(
  page: Page,
  message: string | RegExp,
  timeout: number = 5000
): Promise<void> {
  const notification = page.locator('[data-testid="notification"], [role="alert"]').filter({ hasText: message })
  await notification.waitFor({ state: 'visible', timeout })
}

/**
 * Check if setup is complete
 */
export async function isSetupComplete(page: Page): Promise<boolean> {
  try {
    const indicator = page.locator('[data-setup-complete="true"]')
    await indicator.waitFor({ state: 'attached', timeout: 2000 })
    return true
  } catch {
    return false
  }
}

/**
 * Complete setup wizard
 */
export async function completeSetupWizard(page: Page): Promise<void> {
  // Navigate to setup wizard
  await navigateToRoute(page, '/setup')

  // Wait for welcome step
  await page.waitForSelector('[data-testid="setup-wizard"]', { timeout: 10000 })

  // Click "Get Started" button
  await clickButton(page, /get started/i)

  // Select runtime (Docker Desktop - already selected by default)
  await page.waitForSelector('[data-testid="runtime-selection"]', { timeout: 5000 })
  await clickButton(page, /next/i)

  // Configure settings (use defaults)
  await page.waitForSelector('[data-testid="configuration"]', { timeout: 5000 })
  await clickButton(page, /next/i)

  // Complete setup
  await page.waitForSelector('[data-testid="setup-complete"]', { timeout: 5000 })
  await clickButton(page, /go to dashboard/i)

  // Wait for dashboard to load
  await page.waitForSelector('[data-testid="dashboard"]', { timeout: 10000 })
}

/**
 * Open dashboard window
 */
export async function openDashboard(page: Page): Promise<void> {
  await page.evaluate(() => {
    return (window as any).kai?.openDashboardWindow()
  })
}

/**
 * Take screenshot on failure
 */
export async function screenshotOnFailure(page: Page, testName: string): Promise<void> {
  const screenshotPath = `playwright-report/screenshots/${testName}-failure.png`
  await page.screenshot({ path: screenshotPath, fullPage: true })
}

/**
 * Mock API responses for testing
 */
export function mockApiResponse(page: Page, endpoint: string, response: any): void {
  page.route(`**${endpoint}**, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response)
    })
  })
}

/**
 * Mock API errors for testing
 */
export function mockApiError(page: Page, endpoint: string, errorMessage: string): void {
  page.route(`**${endpoint}`, async (route) => {
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: errorMessage })
    })
  })
}

/**
 * Get log output from log viewer
 */
export async function getLogOutput(page: Page): Promise<string> {
  const logElement = page.locator('[data-testid="log-output"]')
  await logElement.waitFor({ state: 'visible', timeout: 5000 })
  return await logElement.textContent() || ''
}

/**
 * Search in log viewer
 */
export async function searchLogs(page: Page, searchTerm: string): Promise<void> {
  const searchInput = page.locator('[data-testid="log-search"] input')
  await searchInput.fill(searchTerm)

  // Wait for search results
  await page.waitForTimeout(500)
}

/**
 * Clear logs
 */
export async function clearLogs(page: Page): Promise<void> {
  const clearButton = page.locator('button[aria-label="Clear logs"], [data-testid="clear-logs"]')
  await clearButton.click()
}

/**
 * Toggle log follow mode
 */
export async function toggleLogFollow(page: Page): Promise<void> {
  const followButton = page.locator('button[aria-label*="follow"], [data-testid="log-follow"]')
  await followButton.click()
}

/**
 * Get current tab name
 */
export async function getCurrentTab(page: Page): Promise<string> {
  const activeTab = page.locator('[data-testid="tab"][data-active="true"]')
  return await activeTab.getAttribute('data-tab-name') || ''
}

/**
 * Switch to a specific tab
 */
export async function switchToTab(page: Page, tabName: string): Promise<void> {
  const tab = page.locator(`[data-testid="tab"][data-tab-name="${tabName}"]`)
  await tab.click()
  await page.waitForSelector(`[data-testid="tab"][data-tab-name="${tabName}"][data-active="true"]`, { timeout: 5000 })
}
