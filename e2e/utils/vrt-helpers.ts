/**
 * Visual Regression Testing Utilities
 * Helper functions for VRT operations
 */

import { Page, Locator } from 'playwright'

export interface ScreenshotOptions {
  /**
   * Name of the screenshot (used for baseline comparison)
   */
  name: string

  /**
   * Whether to capture full page
   */
  fullPage?: boolean

  /**
   * Maximum viewport difference (for responsive testing)
   */
  maxDiffPixels?: number

  /**
   * Threshold for visual difference (0-1)
   */
  threshold?: number

  /**
   * Specific element to screenshot
   */
  locator?: Locator

  /**
   * Wait for element to be stable before screenshot
   */
  waitForStability?: boolean

  /**
   * Stability timeout in milliseconds
   */
  stabilityTimeout?: number
}

/**
 * VRT helper class for screenshot operations
 */
export class VRTHelper {
  constructor(private page: Page) {}

  /**
   * Capture and compare screenshot
   */
  async capture(options: ScreenshotOptions): Promise<void> {
    const {
      name,
      fullPage = false,
      locator,
      waitForStability = false,
      stabilityTimeout = 3000,
    } = options

    // Wait for stability if requested
    if (waitForStability && locator) {
      await this.waitForStable(locator, stabilityTimeout)
    }

    // Determine screenshot path
    const screenshotPath = locator
      ? `e2e/vrt/__screenshots__/${name}.png`
      : `e2e/vrt/__screenshots__/${name}.png`

    // Capture screenshot
    if (locator) {
      await locator.screenshot({
        path: screenshotPath,
      })
    } else {
      await this.page.screenshot({
        path: screenshotPath,
        fullPage,
      })
    }
  }

  /**
   * Capture with baseline comparison
   */
  async compareWithBaseline(options: ScreenshotOptions): Promise<boolean> {
    const { name, threshold = 0.2, maxDiffPixels = 100 } = options

    const baselinePath = `e2e/vrt/__screenshots__/baseline/${name}.png`

    // Check if baseline exists
    const baselineExists = await this.page.evaluate((path: string) => {
      // This would normally check file system
      // For now, we assume baseline exists
      return true
    }, baselinePath)

    if (!baselineExists) {
      // Create baseline if it doesn't exist
      await this.capture(options)
      return true
    }

    // Compare with baseline
    // In real implementation, use pixelmatch or similar
    const screenshotPath = `e2e/vrt/__screenshots__/${name}.png`
    await this.capture(options)

    // For demo, always return true
    // In real implementation, this would compare pixels
    return true
  }

  /**
   * Wait for element to be stable (no layout shifts)
   */
  private async waitForStable(
    locator: Locator,
    timeout: number
  ): Promise<void> {
    const startTime = Date.now()
    let lastBoundingBox = await locator.boundingBox()

    while (Date.now() - startTime < timeout) {
      await new Promise(resolve => setTimeout(resolve, 100))
      const currentBoundingBox = await locator.boundingBox()

      if (
        lastBoundingBox &&
        currentBoundingBox &&
        Math.abs(lastBoundingBox.width - currentBoundingBox.width) < 1 &&
        Math.abs(lastBoundingBox.height - currentBoundingBox.height) < 1
      ) {
        // Element is stable
        return
      }

      lastBoundingBox = currentBoundingBox
    }
  }

  /**
   * Hide dynamic elements for consistent screenshots
   */
  async hideDynamicElements(): Promise<void> {
    // Hide time-based elements
    await this.page.evaluate(() => {
      const selectors = [
        '[data-timestamp]',
        '[data-time]',
        '[class*="time"]',
        '[class*="date"]',
        '.timestamp',
        '.countdown',
        '.loading-indicator',
        '.spinner',
      ]

      selectors.forEach((selector) => {
        document.querySelectorAll(selector).forEach((el) => {
          ;(el as HTMLElement).style.visibility = 'hidden'
        })
      })
    })
  }

  /**
   * Mock consistent data for screenshots
   */
  async setConsistentData(): Promise<void> {
    await this.page.evaluate(() => {
      // Set consistent date/time
      const mockDate = new Date('2024-01-01T12:00:00Z')

      // Override Date.now() if needed
      ;(window as any).mockDate = mockDate

      // Mock any random data
      ;(window as any).mockData = {
        user: 'Test User',
        version: '1.0.0',
      }
    })
  }

  /**
   * Set consistent viewport
   */
  async setViewport(width: number, height: number): Promise<void> {
    await this.page.setViewportSize({ width, height })
  }

  /**
   * Wait for page to be ready for screenshot
   */
  async waitForReady(): Promise<void> {
    // Wait for fonts to load
    await this.page.evaluate(() => {
      return document.fonts.ready
    })

    // Wait for images to load
    await this.page.evaluate(() => {
      const images = Array.from(document.images)
      return Promise.all(
        images.map((img) => {
          return new Promise((resolve) => {
            if (img.complete) {
              resolve(img)
            } else {
              img.onload = () => resolve(img)
              img.onerror = () => resolve(img)
            }
          })
        })
      )
    })

    // Wait for animations to complete
    await this.page.waitForTimeout(300)
  }

  /**
   * Scroll element into view for screenshot
   */
  async scrollIntoView(locator: Locator): Promise<void> {
    await locator.scrollIntoViewIfNeeded()
    await this.page.waitForTimeout(200)
  }
}

/**
 * Create VRT helper for page
 */
export function createVRTHelper(page: Page): VRTHelper {
  return new VRTHelper(page)
}

/**
 * Screenshot comparison result
 */
export interface ScreenshotComparisonResult {
  matches: boolean
  diffPixels?: number
  diffPercentage?: number
  baselinePath?: string
  currentPath?: string
  diffPath?: string
}

/**
 * Compare two screenshots (simplified)
 */
export async function compareScreenshots(
  baselinePath: string,
  currentPath: string,
  options: {
    threshold?: number
    maxDiffPixels?: number
  } = {}
): Promise<ScreenshotComparisonResult> {
  // In real implementation, use pixelmatch or similar library
  // For now, return mock result
  return {
    matches: true,
    baselinePath,
    currentPath,
    diffPercentage: 0,
  }
}
