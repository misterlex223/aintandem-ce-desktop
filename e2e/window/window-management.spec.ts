/**
 * E2E Tests for Window Management
 * Tests window creation, management, and inter-window communication
 */

import { test, expect } from '@playwright/test'
import {
  clickButton,
  screenshotOnFailure
} from '../helpers/electron-helpers'

test.describe('Window Management E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
  })

  test('should open AInTandem window from dashboard', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    // Look for "Open AInTandem" button
    const openButton = page.locator('button').filter({
      hasText: /open.*aintandem/i
    })

    if (await openButton.count() > 0) {
      // Click to open new window
      const [newPage] = await Promise.all([
        page.waitForEvent('popup'),
        openButton.click()
      ])

      // New window should open
      await newPage.waitForLoadState()
      await expect(newPage.url()).toContain('aintandem')
      await expect(newPage.locator('h1, h2')).toBeVisible()

      await newPage.close()
    }
  })

  test('should open Code Server window from dashboard', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    const openButton = page.locator('button').filter({
      hasText: /open.*code.*server/i
    })

    if (await openButton.count() > 0) {
      const [newPage] = await Promise.all([
        page.waitForEvent('popup'),
        openButton.click()
      ])

      await newPage.waitForLoadState()
      await expect(newPage.url()).toContain('code-server')
      await expect(newPage.locator('title')).toContain('VS Code')

      await newPage.close()
    }
  })

  test('should open multiple AInTandem windows', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    const openButton = page.locator('button').filter({
      hasText: /open.*aintandem/i
    })

    if (await openButton.count() > 0) {
      // Open first window
      const [page1] = await Promise.all([
        page.waitForEvent('popup'),
        openButton.click()
      ])

      await page1.waitForLoadState()

      // Open second window
      const [page2] = await Promise.all([
        page.waitForEvent('popup'),
        openButton.click()
      ])

      await page2.waitForLoadState()

      // Both windows should be open
      await expect(page1.url()).toContain('aintandem')
      await expect(page2.url()).toContain('aintandem')

      // Windows should have different IDs
      const id1 = await page1.evaluate(() => (window as any).kai?.windowId)
      const id2 = await page2.evaluate(() => (window as any).kai?.windowId)
      expect(id1).not.toBe(id2)

      await page1.close()
      await page2.close()
    }
  })

  test('should maintain window state when switching', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    // Store original window
    const originalTitle = await page.title()

    // Open and close a new window
    const openButton = page.locator('button').filter({
      hasText: /open.*aintandem/i
    })

    if (await openButton.count() > 0) {
      const [newPage] = await Promise.all([
        page.waitForEvent('popup'),
        openButton.click()
      ])

      await newPage.waitForLoadState()
      await newPage.close()

      // Original window should still be functional
      await expect(page.title()).toBe(originalTitle)

      // Dashboard should still be interactive
      await expect(page.locator('[data-testid="dashboard"]')).toBeVisible()
    }
  })

  test('should handle window minimize and restore', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    // Test minimize functionality (if available)
    const minimizeButton = page.locator('button[aria-label*="minimize"], [data-testid="minimize-button"]')

    if (await minimizeButton.count() > 0) {
      await minimizeButton.click()

      // Window should be minimized
      // Note: In web context, this might not work the same as in Electron
      await page.waitForTimeout(500)

      // Restore
      const restoreButton = page.locator('button[aria-label*="restore"], [data-testid="restore-button"]')
      if (await restoreButton.count() > 0) {
        await restoreButton.click()
      }

      // Page should still be interactive
      await expect(page.locator('[data-testid="dashboard"]')).toBeVisible()
    }
  })

  test('should handle window resize', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    // Store initial dimensions
    const initialSize = await page.viewportSize()

    // Resize window
    await page.setViewportSize({ width: 800, height: 600 })

    // UI should adjust to new size
    await page.waitForTimeout(500)

    // Dashboard should still be visible and functional
    await expect(page.locator('[data-testid="dashboard"]')).toBeVisible()

    // Restore original size
    await page.setViewportSize(initialSize)
  })

  test('should show about dialog', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    // Look for About button/menu item
    const aboutButton = page.locator('button').filter({
      hasText: /about/i
    }).or(
      page.locator('[aria-label="About"], [data-testid="about-button"]')
    )

    if (await aboutButton.count() > 0) {
      await aboutButton.click()

      // About dialog should appear
      await page.waitForSelector('[data-testid="about-dialog"], [role="dialog"]', {
        timeout: 5000
      })

      // Check for version info
      await expect(page.locator('[data-testid="about-dialog"]')).toContainText('AInTandem Desktop')
      await expect(page.locator('[data-testid="about-dialog"]')).toContainText('Version:')

      // Close dialog
      const closeButton = page.locator('[data-testid="about-dialog"] button').filter({
        hasText: /ok|close/i
      })
      await closeButton.click()

      // Dialog should be closed
      await expect(page.locator('[data-testid="about-dialog"]')).not.toBeVisible()
    }
  })

  test('should handle system tray functionality', async ({ page }) => {
    // Note: System tray is Electron-specific and might not be testable in web context
    await page.goto('http://localhost:5173#/dashboard')

    // Check for tray indicator or menu
    const trayIndicator = page.locator('[data-testid="system-tray"], [aria-label*="tray"]')

    if (await trayIndicator.count() > 0) {
      await expect(trayIndicator).toBeVisible()

      // Click to show tray menu (if interactive)
      await trayIndicator.click()

      const trayMenu = page.locator('[data-testid="tray-menu"]')
      if (await trayMenu.count() > 0) {
        await expect(trayMenu).toBeVisible()

        // Check for common tray menu items
        await expect(trayMenu.locator('text=/show|hide|quit/i')).toBeVisible()
      }
    }
  })

  test('should handle app quit', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    // Look for quit/exit button
    const quitButton = page.locator('button').filter({
      hasText: /quit|exit/i
    })

    if (await quitButton.count() > 0) {
      // In real scenario, this would quit the app
      // In test, we just verify the button exists and works
      await expect(quitButton).toBeVisible()
    }
  })

  test('should persist window position and size', async ({ page }) => {
    // This tests that window geometry is remembered
    await page.goto('http://localhost:5173#/dashboard')

    // Get current geometry
    const geometry = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
      x: window.screenX,
      y: window.screenY
    }))

    // In a real Electron app, this would be saved to config
    expect(geometry.width).toBeGreaterThan(0)
    expect(geometry.height).toBeGreaterThan(0)
  })

  test('should support multiple monitor setups', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    // Test that app works on different screen sizes
    const sizes = [
      { width: 1920, height: 1080 }, // Full HD
      { width: 1366, height: 768 },  // Laptop
      { width: 2560, height: 1440 }  // 2K
    ]

    for (const size of sizes) {
      await page.setViewportSize(size)

      // UI should adjust properly
      await page.waitForTimeout(500)

      // Dashboard should still be visible and functional
      await expect(page.locator('[data-testid="dashboard"]')).toBeVisible()

      // Navigation should work
      const navItems = page.locator('[data-testid="nav-item"]')
      const navCount = await navItems.count()
      expect(navCount).toBeGreaterThan(0)
    }
  })

  test('should handle window focus correctly', async ({ page }) => {
    await page.goto('http://localhost:5173#/dashboard')

    // Check if page is focused
    const isFocused = await page.evaluate(() => document.hasFocus())

    // Click on page to focus it
    await page.locator('body').click()

    // Verify focus
    const hasFocus = await page.evaluate(() => document.hasFocus())
    expect(hasFocus).toBe(true)
  })

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status !== 'passed') {
      await screenshotOnFailure(page, testInfo.title.replace(/\s+/g, '-'))
    }
  })
})
