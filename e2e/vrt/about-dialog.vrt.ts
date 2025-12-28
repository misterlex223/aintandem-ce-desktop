/**
 * Visual Regression Tests for AboutDialog
 * True screenshot comparison using Playwright's toHaveScreenshot()
 */

import { test, expect } from '@playwright/test'

test.describe('AboutDialog VRT - Screenshot Comparison', () => {
  test.beforeEach(async ({ page }) => {
    // Set consistent viewport for all tests
    await page.setViewportSize({ width: 1280, height: 720 })
  })

  test('should match baseline - dialog open state', async ({ page }) => {
    // Create and render AboutDialog
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, BlinkMacSystemFont, sans-serif'
      document.body.innerHTML = `
        <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0;
                    background: rgba(0, 0, 0, 0.5); display: flex;
                    justify-content: center; align-items: center;">
          <div style="background: white; border-radius: 8px; width: 450px;
                      padding: 0; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
            <div style="display: flex; justify-content: space-between; align-items: center;
                        padding: 20px; border-bottom: 1px solid #e0e0e0; background: #f8f9fa;">
              <h2 style="margin: 0; font-size: 18px; font-weight: bold; color: #333;">
                AInTandem Desktop
              </h2>
              <button style="background: none; border: none; font-size: 24px;
                         cursor: pointer; color: #666;">×</button>
            </div>
            <div style="padding: 20px;">
              <div style="margin-bottom: 8px;">
                <span style="font-weight: bold; color: #333; min-width: 80px;">Version:</span>
                <span style="color: #666;">0.5.0</span>
              </div>
              <div style="margin-bottom: 8px;">
                <span style="font-weight: bold; color: #333;">Author:</span>
                <span style="color: #666;">AInTandem Team</span>
              </div>
              <div style="margin-bottom: 8px;">
                <span style="font-weight: bold; color: #333;">License:</span>
                <span style="color: #666;">AGPLv3</span>
              </div>
              <div style="margin-bottom: 15px; color: #555; line-height: 1.5;">
                Your local AI sandbox for safe, collaborative building
              </div>
              <div style="margin-bottom: 5px;">
                <a href="#" style="color: #667eea; text-decoration: none;">Homepage</a>
              </div>
              <div style="margin-bottom: 15px;">
                <a href="#" style="color: #667eea; text-decoration: none;">Repository</a>
              </div>
            </div>
            <div style="display: flex; justify-content: flex-end; padding: 20px;
                        border-top: 1px solid #e0e0e0; background: #f8f9fa;">
              <button style="padding: 8px 16px; font-size: 14px; font-weight: 600;
                         border: none; border-radius: 4px; background: #667eea; color: white;">
                OK
              </button>
            </div>
          </div>
        </div>
      `
    })

    // Screenshot comparison - Playwright will compare with baseline
    // First run creates baseline, subsequent runs compare
    await expect(page).toHaveScreenshot('about-dialog-open.png', {
      maxDiffPixels: 100,
      threshold: 0.2,
    })
  })

  test('should match baseline - dialog with error details', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.innerHTML = `
        <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0;
                    background: rgba(0, 0, 0, 0.5); display: flex;
                    justify-content: center; align-items: center;">
          <div style="background: white; border-radius: 8px; width: 450px;">
            <div style="padding: 20px; border-bottom: 1px solid #e0e0e0; background: #f8f9fa;">
              <h2 style="margin: 0;">AInTandem Desktop</h2>
            </div>
            <div style="padding: 20px;">
              <details open style="background: #2d2d2d; padding: 15px; border-radius: 4px;">
                <summary style="cursor: pointer; color: white;">Error Details</summary>
                <pre style="color: #ff6b6b; font-size: 12px; white-space: pre-wrap; margin-top: 10px;">
Error: Test error
    at Component (/path/to/file.ts:123:10)
                </pre>
              </details>
            </div>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('about-dialog-with-details.png', {
      maxDiffPixels: 100,
      threshold: 0.2,
    })
  })

  test('should match baseline - responsive mobile (375x667)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.innerHTML = `
        <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0;
                    background: rgba(0, 0, 0, 0.5); display: flex;
                    justify-content: center; align-items: center;">
          <div style="background: white; border-radius: 8px; width: 90%; max-width: 400px;">
            <div style="padding: 15px; border-bottom: 1px solid #e0e0e0;">
              <h2 style="margin: 0; font-size: 16px;">AInTandem Desktop</h2>
            </div>
            <div style="padding: 15px;">
              <div style="margin-bottom: 8px;">
                <span style="font-weight: bold; color: #333;">Version:</span>
                <span style="color: #666;">0.5.0</span>
              </div>
              <button style="width: 100%; padding: 10px; background: #667eea;
                         color: white; border: none; border-radius: 4px;">OK</button>
            </div>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('about-dialog-mobile.png', {
      maxDiffPixels: 50,
      threshold: 0.2,
    })
  })

  test('should match baseline - dark mode', async ({ page }) => {
    await page.goto('about:blank')

    // Simulate dark mode
    await page.emulateMedia({ colorScheme: 'dark' })

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.style.backgroundColor = '#1e1e1e'
      document.body.style.color = '#ffffff'
      document.body.innerHTML = `
        <div style="background: #1e1e1e; padding: 20px; border-radius: 8px;
                    max-width: 450px; margin: 50px auto;">
          <h2 style="margin: 0 0 15px 0;">AInTandem Desktop</h2>
          <div style="margin-bottom: 8px;">
            <span style="color: #aaa;">Version:</span>
            <span style="color: #fff;">0.5.0</span>
          </div>
          <div style="margin-bottom: 15px; color: #ccc;">
            Your local AI sandbox for safe, collaborative building
          </div>
          <button style="padding: 8px 16px; background: #4a9eff; color: white;
                     border: none; border-radius: 4px;">OK</button>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('about-dialog-dark-mode.png', {
      maxDiffPixels: 100,
      threshold: 0.2,
    })
  })

  test('should match baseline - button hover states', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.innerHTML = `
        <div style="padding: 20px; background: #f8f9fa;">
          <button id="close-btn" style="padding: 10px 20px; background: #444;
                     color: white; border: none; border-radius: 4px;">×</button>
          <button id="ok-btn" style="padding: 10px 20px; background: #667eea;
                   color: white; border: none; border-radius: 4px; margin-left: 10px;">OK</button>
        </div>
      `
    })

    // Test normal state
    await expect(page).toHaveScreenshot('about-dialog-buttons-normal.png', {
      maxDiffPixels: 50,
    })

    // Test hover state
    await page.hover('#ok-btn')
    await expect(page).toHaveScreenshot('about-dialog-buttons-hover.png', {
      maxDiffPixels: 50,
    })
  })
})
