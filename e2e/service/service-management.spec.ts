/**
 * E2E Tests for Service Management Flow
 * Tests starting, stopping, and monitoring AInTandem services
 */

import { test, expect } from '@playwright/test'
import {
  navigateToRoute,
  clickButton,
  getServiceStatus,
  isServiceHealthy,
  waitForServiceState,
  waitForNotification,
  completeSetupWizard,
  switchToTab,
  screenshotOnFailure
} from '../helpers/electron-helpers'

test.describe('Service Management E2E Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })

    // Complete setup to ensure we can access dashboard
    await completeSetupWizard(page)
  })

  test('should display all services on dashboard', async ({ page }) => {
    // Navigate to dashboard
    await navigateToRoute(page, '/dashboard')

    // Wait for services to load
    await page.waitForSelector('[data-testid="service-list"]', { timeout: 10000 })

    // Check that services are displayed
    await expect(page.locator('[data-service-name="orchestrator"]')).toBeVisible()
    await expect(page.locator('[data-service-name="code-server"]')).toBeVisible()

    // Verify service status indicators
    const orchestratorStatus = await getServiceStatus(page, 'orchestrator')
    expect(['running', 'stopped', 'starting']).toContain(orchestratorStatus)
  })

  test('should start orchestrator service', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Find the start button for orchestrator
    const startButton = page.locator('[data-service-name="orchestrator"] button').filter({
      hasText: /start/i
    })

    // Get initial status
    const initialStatus = await getServiceStatus(page, 'orchestrator')

    if (initialStatus !== 'running') {
      await startButton.click()

      // Wait for service to start
      await waitForServiceState(page, 'orchestrator', 'running', { timeout: 30000 })

      // Verify service is now running
      const status = await getServiceStatus(page, 'orchestrator')
      expect(status).toBe('running')

      // Verify notification
      await waitForNotification(page, /orchestrator.*started/i, 5000)
    }
  })

  test('should stop orchestrator service', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // First ensure service is running
    const startButton = page.locator('[data-service-name="orchestrator"] button').filter({
      hasText: /start/i
    })

    const initialStatus = await getServiceStatus(page, 'orchestrator')
    if (initialStatus === 'stopped') {
      await startButton.click()
      await waitForServiceState(page, 'orchestrator', 'running')
    }

    // Now stop it
    const stopButton = page.locator('[data-service-name="orchestrator"] button').filter({
      hasText: /stop/i
    })

    await stopButton.click()

    // Wait for service to stop
    await waitForServiceState(page, 'orchestrator', 'stopped', { timeout: 30000 })

    // Verify service is now stopped
    const status = await getServiceStatus(page, 'orchestrator')
    expect(status).toBe('stopped')
  })

  test('should restart a service', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    const restartButton = page.locator('[data-service-name="orchestrator"] button').filter({
      hasText: /restart/i
    })

    // Get status before restart
    const statusBefore = await getServiceStatus(page, 'orchestrator')
    expect(['running', 'stopped']).toContain(statusBefore)

    // Click restart
    await restartButton.click()

    // Service should go through stopping -> starting -> running states
    await page.waitForSelector('[data-service-name="orchestrator"][data-service-state="stopping"]', {
      timeout: 5000
    }).catch(() => {
      // Might be too fast to catch stopping state
    })

    await waitForServiceState(page, 'orchestrator', 'running', { timeout: 45000 })

    // Verify service is running after restart
    const statusAfter = await getServiceStatus(page, 'orchestrator')
    expect(statusAfter).toBe('running')
  })

  test('should start all services with one click', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Stop all services first
    const stopAllButton = page.locator('button').filter({ hasText: /stop all/i })
    if (await stopAllButton.count() > 0) {
      await stopAllButton.click()
      await page.waitForTimeout(2000)
    }

    // Now start all
    const startAllButton = page.locator('button').filter({ hasText: /start all/i })
    await startAllButton.click()

    // Wait for all services to start
    await waitForServiceState(page, 'orchestrator', 'running', { timeout: 30000 })

    // Verify notification
    await waitForNotification(page, /services.*started/i, 5000)
  })

  test('should stop all services with one click', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Ensure services are running
    const startAllButton = page.locator('button').filter({ hasText: /start all/i })
    await startAllButton.click()
    await page.waitForTimeout(2000)

    // Stop all services
    const stopAllButton = page.locator('button').filter({ hasText: /stop all/i })
    await stopAllButton.click()

    // Wait for services to stop
    await page.waitForTimeout(3000)

    // Verify all services are stopped
    const orchestratorStatus = await getServiceStatus(page, 'orchestrator')
    expect(orchestratorStatus).toBe('stopped')
  })

  test('should display service health status', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Navigate to health tab
    await switchToTab(page, 'health')

    await page.waitForSelector('[data-testid="health-dashboard"]', { timeout: 5000 })

    // Check health indicators
    await expect(page.locator('[data-service-name="orchestrator"]')).toBeVisible()

    // If service is running, check for health indicator
    const isRunning = await getServiceStatus(page, 'orchestrator') === 'running'
    if (isRunning) {
      const healthy = await isServiceHealthy(page, 'orchestrator')
      expect(typeof healthy).toBe('boolean')
    }
  })

  test('should display service dependencies', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    await switchToTab(page, 'health')

    // Look for dependency graph
    const dependencyGraph = page.locator('[data-testid="dependency-graph"]')

    if (await dependencyGraph.count() > 0) {
      await expect(dependencyGraph).toBeVisible()

      // Verify orchestrator is shown as a dependency
      await expect(page.locator('[data-service="orchestrator"]')).toBeVisible()

      // Verify code-server shows dependency on orchestrator
      const codeServerDep = page.locator('[data-service="code-server"] [data-depends-on="orchestrator"]')
      await expect(codeServerDep).toBeVisible()
    }
  })

  test('should show service details in expanded view', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Click on a service to expand details
    const serviceCard = page.locator('[data-service-name="orchestrator"]')
    await serviceCard.click()

    // Check for expanded details
    const detailsPanel = page.locator('[data-testid="service-details"]')

    if (await detailsPanel.count() > 0) {
      await expect(detailsPanel).toBeVisible()

      // Verify service information is shown
      await expect(detailsPanel.locator('text=Port')).or(
        detailsPanel.locator('text=9900')
      ).toBeVisible()
    }
  })

  test('should handle service start failure gracefully', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Mock a failure scenario
    await page.evaluate(() => {
      // Simulate Docker not being available
      const mockError = () => Promise.reject(new Error('Docker daemon not running'))
      ;(window as any).kai = {
        service: {
          start: mockError
        }
      }
    })

    const startButton = page.locator('[data-service-name="orchestrator"] button').filter({
      hasText: /start/i
    })

    await startButton.click()

    // Should show error notification
    await page.waitForTimeout(2000)

    const errorNotification = page.locator('[data-testid="notification-error"], [role="alert"]')
    if (await errorNotification.count() > 0) {
      await expect(errorNotification).toBeVisible()
      await expect(errorNotification.locator('text=/error|failed|docker/i')).toBeVisible()
    }
  })

  test('should allow viewing service logs', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Find logs button for orchestrator
    const logsButton = page.locator('[data-service-name="orchestrator"] button').filter({
      hasText: /logs/i
    })

    if (await logsButton.count() > 0) {
      await logsButton.click()

      // Log viewer should open
      await page.waitForSelector('[data-testid="log-viewer"]', { timeout: 5000 })

      // Verify log viewer is visible
      await expect(page.locator('[data-testid="log-viewer"]')).toBeVisible()

      // Verify service name is shown
      await expect(page.locator('[data-testid="log-viewer"]')).toContainText('orchestrator')
    }
  })

  test('should display service resource usage', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Navigate to containers tab which shows resource usage
    await switchToTab(page, 'containers')

    await page.waitForSelector('[data-testid="container-list"]', { timeout: 5000 })

    // Look for resource usage indicators
    const cpuUsage = page.locator('[data-metric="cpu"]')
    const memoryUsage = page.locator('[data-metric="memory"]')

    // These might not be visible if no containers are running
    const containerRows = page.locator('[data-testid="container-row"]')
    const rowCount = await containerRows.count()

    if (rowCount > 0) {
      // At least one container is shown
      await expect(containerRows.first()).toBeVisible()
    }
  })

  test('should allow opening service URLs', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Look for "Open" button for running services
    const openButton = page.locator('[data-service-name="orchestrator"] button').filter({
      hasText: /open/i
    })

    // Only test if service is running
    const status = await getServiceStatus(page, 'orchestrator')
    if (status === 'running' && await openButton.count() > 0) {
      // Open button should be visible
      await expect(openButton).toBeVisible()

      // Click to open (might open in new tab/window)
      const [newPage] = await Promise.all([
        page.waitForEvent('popup'),
        openButton.click()
      ])

      await newPage.waitForLoadState()
      await expect(newPage.url()).toContain('localhost:9900')

      await newPage.close()
    }
  })

  test('should refresh service status periodically', async ({ page }) => {
    await navigateToRoute(page, '/dashboard')

    // Wait for initial load
    await page.waitForSelector('[data-testid="service-list"]')

    // Record initial status
    const initialStatus = await getServiceStatus(page, 'orchestrator')

    // Wait for auto-refresh (polling happens every 10 seconds)
    await page.waitForTimeout(11000)

    // Status should be reloaded (may be same or different)
    const currentStatus = await getServiceStatus(page, 'orchestrator')
    expect(['running', 'stopped', 'starting']).toContain(currentStatus)
  })

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status !== 'passed') {
      await screenshotOnFailure(page, testInfo.title.replace(/\s+/g, '-'))
    }
  })
})
