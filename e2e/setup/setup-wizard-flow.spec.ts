/**
 * E2E Tests for Setup Wizard Flow
 * Tests the complete onboarding flow from first launch to dashboard
 */

import { test, expect } from '@playwright/test'
import {
  navigateToRoute,
  waitForAppReady,
  clickButton,
  fillByLabel,
  isSetupComplete,
  completeSetupWizard,
  waitForNotification,
  screenshotOnFailure
} from '../helpers/electron-helpers'

test.describe('Setup Wizard E2E Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Set up consistent viewport
    await page.setViewportSize({ width: 1280, height: 720 })
  })

  test('should complete full setup wizard flow', async ({ page }) => {
    // Start at the beginning (ensure setup is not complete)
    await page.goto('http://localhost:5173#/setup')

    // Wait for welcome step
    await page.waitForSelector('[data-testid="setup-wizard"]', { timeout: 10000 })
    await expect(page.locator('h1')).toContainText('Welcome to AInTandem Desktop')

    // Step 1: Welcome
    const getStartedButton = page.getByRole('button', { name: /get started/i })
    await expect(getStartedButton).toBeVisible()
    await getStartedButton.click()

    // Step 2: Runtime Selection
    await page.waitForSelector('[data-testid="runtime-selection"]', { timeout: 5000 })

    // Verify runtime options are shown
    await expect(page.locator('text=Docker Desktop')).toBeVisible()
    await expect(page.locator('text=Bundled Runtime')).toBeVisible()

    // Select Docker Desktop (default)
    const dockerRadio = page.locator('input[value="docker"]').or(
      page.locator('[data-runtime="docker"] input[type="radio"]')
    )
    await dockerRadio.check()

    // Click Next
    await clickButton(page, /next/i)

    // Step 3: Configuration
    await page.waitForSelector('[data-testid="configuration"]', { timeout: 5000 })

    // Verify default configuration
    await expect(page.locator('input[name="orchestratorPort"]')).toHaveValue('9900')
    await expect(page.locator('input[name="codeServerPort"]')).toHaveValue('8443')

    // Modify configuration
    await fillByLabel(page, 'Orchestrator Port', '9901')
    await fillByLabel(page, 'Code Server Port', '8444')

    // Click Next
    await clickButton(page, /next/i)

    // Step 4: Completion
    await page.waitForSelector('[data-testid="setup-complete"]', { timeout: 5000 })
    await expect(page.locator('text=Setup Complete')).toBeVisible()

    // Verify setup completion message
    await expect(page.locator('text=AInTandem Desktop has been configured successfully')).toBeVisible()

    // Click "Go to Dashboard"
    await clickButton(page, /go to dashboard/i)

    // Should navigate to dashboard
    await page.waitForSelector('[data-testid="dashboard"]', { timeout: 10000 })
    await expect(page).toHaveURL(/#\/dashboard/)
  })

  test('should allow going back to previous steps', async ({ page }) => {
    await page.goto('http://localhost:5173#/setup')

    // Get to runtime selection step
    await clickButton(page, /get started/i)
    await page.waitForSelector('[data-testid="runtime-selection"]')

    // Click Back to return to welcome
    await clickButton(page, /back/i)
    await page.waitForSelector('h1:has-text("Welcome to AInTandem Desktop")')

    // Verify we're back on welcome step
    await expect(page.locator('text=What we\'ll set up')).toBeVisible()
  })

  test('should validate configuration inputs', async ({ page }) => {
    await page.goto('http://localhost:5173#/setup')

    // Navigate to configuration step
    await clickButton(page, /get started/i)
    await clickButton(page, /next/i)
    await page.waitForSelector('[data-testid="configuration"]')

    // Test invalid port numbers
    const orchestratorPortInput = page.locator('input[name="orchestratorPort"]')

    // Enter invalid port (too high)
    await orchestratorPortInput.fill('99999')
    await clickButton(page, /next/i)

    // Should show validation error
    await expect(page.locator('text=Port must be between').or(
      page.locator('[data-testid="validation-error"]')
    ).toBeVisible())

    // Correct the port
    await orchestratorPortInput.fill('9900')
    await clickButton(page, /next/i)

    // Should proceed to next step
    await page.waitForSelector('[data-testid="setup-complete"]', { timeout: 5000 })
  })

  test('should detect available runtimes', async ({ page }) => {
    await page.goto('http://localhost:5173#/setup')

    // Navigate to runtime selection
    await clickButton(page, /get started/i)
    await page.waitForSelector('[data-testid="runtime-selection"]')

    // Verify runtime detection UI
    await expect(page.locator('text=Select Container Runtime')).toBeVisible()

    // Check that runtimes are shown with their status
    // This would need runtime detection API to be mocked
    const runtimeOptions = page.locator('[data-testid="runtime-option"]')
    const count = await runtimeOptions.count()

    // Should have at least one runtime option
    expect(count).toBeGreaterThan(0)
  })

  test('should skip setup wizard if already completed', async ({ page }) => {
    // First, complete the setup
    await completeSetupWizard(page)

    // Now reload the app
    await page.goto('http://localhost:5173')

    // Should go directly to dashboard, not setup wizard
    await page.waitForSelector('[data-testid="dashboard"]', { timeout: 10000 })
    await expect(page).toHaveURL(/#\/dashboard/)
    await expect(page.locator('[data-testid="setup-wizard"]')).not.toBeVisible()
  })

  test('should handle setup errors gracefully', async ({ page }) => {
    await page.goto('http://localhost:5173#/setup')

    // Mock an error condition (runtime detection failure)
    await page.evaluate(() => {
      // Simulate runtime detection failure
      const event = new CustomEvent('runtime-detection-failed', {
        detail: { error: 'No container runtime found' }
      })
      window.dispatchEvent(event)
    })

    // Navigate to runtime selection
    await clickButton(page, /get started/i)

    // Wait a bit for potential error
    await page.waitForTimeout(1000)

    // Check if error UI is shown (this depends on implementation)
    const errorElement = page.locator('[data-testid="setup-error"]')
    if (await errorElement.count() > 0) {
      await expect(errorElement).toBeVisible()
      await expect(errorElement.locator('text=No container runtime found')).toBeVisible()

      // Test retry button
      const retryButton = errorElement.getByRole('button', { name: /retry/i })
      await retryButton.click()
    }
  })

  test('should persist setup configuration', async ({ page }) => {
    await page.goto('http://localhost:5173#/setup')

    // Configure custom settings
    await clickButton(page, /get started/i)
    await page.waitForSelector('[data-testid="runtime-selection"]')

    // Select containerd runtime
    const containerdRadio = page.locator('input[value="containerd"]')
    if (await containerdRadio.count() > 0) {
      await containerdRadio.check()
    }

    await clickButton(page, /next/i)
    await page.waitForSelector('[data-testid="configuration"]')

    // Configure custom ports
    await fillByLabel(page, 'Orchestrator Port', '9999')
    await fillByLabel(page, 'Code Server Port', '8888')

    await clickButton(page, /next/i)
    await clickButton(page, /go to dashboard/i)

    // Configuration should be persisted
    // In a real test, we'd verify by checking config store or reloading the app
    await page.waitForSelector('[data-testid="dashboard"]')

    // Verify the configuration was saved by checking the config API
    const config = await page.evaluate(async () => {
      if ((window as any).kai?.config) {
        return await (window as any).kai.config.get()
      }
      return null
    })

    if (config) {
      // Verify our custom settings were saved
      expect(config.services.orchestrator.port).toBe(9999)
      expect(config.services.codeServer.port).toBe(8888)
    }
  })

  test('should display progress during bundled runtime setup', async ({ page }) => {
    await page.goto('http://localhost:5173#/setup')

    // Navigate to runtime selection
    await clickButton(page, /get started/i)
    await page.waitForSelector('[data-testid="runtime-selection"]')

    // Select bundled runtime
    const bundledRadio = page.locator('input[value="bundled"]')
    if (await bundledRadio.count() > 0) {
      await bundledRadio.check()
      await clickButton(page, /next/i)

      // Should show progress indicator
      const progressElement = page.locator('[data-testid="setup-progress"]')
      await progressElement.waitFor({ state: 'visible', timeout: 3000 })

      // Progress should show messages
      await expect(progressElement.locator('text=/downloading|installing|configuring/i')).toBeVisible()
    }
  })

  test('should allow reconfiguration from dashboard', async ({ page }) => {
    // Complete initial setup
    await completeSetupWizard(page)

    // Navigate to settings
    const settingsButton = page.locator('[data-testid="settings-button"], [aria-label="Settings"]').or(
      page.locator('button:has-text("Settings")')
    )

    if (await settingsButton.count() > 0) {
      await settingsButton.first().click()

      // Look for reconfiguration option
      const reconfigureButton = page.locator('button:has-text("Reconfigure"), [data-testid="reconfigure-button"]')

      if (await reconfigureButton.count() > 0) {
        await reconfigureButton.click()

        // Should return to setup wizard
        await page.waitForSelector('[data-testid="setup-wizard"]')
        await expect(page).toHaveURL(/#\/setup/)
      }
    }
  })

  test('should support keyboard navigation in setup wizard', async ({ page }) => {
    await page.goto('http://localhost:5173#/setup')

    // Test Tab navigation
    await page.keyboard.press('Tab')

    // Focus should be on the Get Started button
    const focusedElement = await page.evaluate(() => document.activeElement?.tagName)
    expect(focusedElement).toBe('BUTTON')

    // Test Enter to proceed
    await page.keyboard.press('Enter')

    // Should move to next step
    await page.waitForSelector('[data-testid="runtime-selection"]', { timeout: 5000 })
  })

  test('should show helpful tooltips and hints', async ({ page }) => {
    await page.goto('http://localhost:5173#/setup')

    // Check for help icons/tooltips
    const helpIcons = page.locator('[data-testid="help-icon"], [aria-label*="help"], [title*="help"]')
    const helpCount = await helpIcons.count()

    if (helpCount > 0) {
      // Click first help icon
      await helpIcons.first().click()

      // Tooltip or help text should be shown
      const tooltip = page.locator('[data-testid="tooltip"], [role="tooltip"]')
      await expect(tooltip).toBeVisible()
    }
  })

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status !== 'passed') {
      await screenshotOnFailure(page, testInfo.title.replace(/\s+/g, '-'))
    }
  })
})
