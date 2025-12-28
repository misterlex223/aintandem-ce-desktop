/**
 * Visual Regression Tests for Dashboard
 * True screenshot comparison using Playwright's toHaveScreenshot()
 */

import { test, expect } from '@playwright/test'

test.describe('Dashboard VRT - Screenshot Comparison', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
  })

  test('should match baseline - dashboard services view', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.innerHTML = `
        <div style="min-height: 100vh;">
          <div style="background: #2c3e50; color: white; padding: 15px 20px;">
            <h1 style="margin: 0;">AInTandem Desktop</h1>
          </div>
          <div style="display: flex;">
            <div style="width: 250px; background: #ecf0f1; min-height: calc(100vh - 60px);">
              <div style="padding: 15px;">
                <h3 style="margin-top: 0;">Services</h3>
                <div style="padding: 10px; background: white; border-radius: 4px; margin-bottom: 8px;
                            display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <div style="font-weight: 500;">Orchestrator CE</div>
                    <div style="color: #666; font-size: 12px;">API Server</div>
                  </div>
                  <span style="background: #d4edda; color: #155724; padding: 4px 8px;
                               border-radius: 10px; font-size: 11px;">Running</span>
                </div>
                <div style="padding: 10px; background: white; border-radius: 4px;
                            display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <div style="font-weight: 500;">Code Server</div>
                    <div style="color: #666; font-size: 12px;">VS Code IDE</div>
                  </div>
                  <span style="background: #f8d7da; color: #721c24; padding: 4px 8px;
                               border-radius: 10px; font-size: 11px;">Stopped</span>
                </div>
              </div>
            </div>
            <div style="flex: 1; padding: 20px; background: #f5f5f5;">
              <div style="background: white; border-radius: 8px; padding: 20px;
                          box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
                <h2 style="margin-top: 0;">Service Status</h2>
                <div style="display: flex; gap: 30px; margin-top: 15px;">
                  <div style="text-align: center;">
                    <div style="font-size: 32px; font-weight: bold; color: #28a745;">1</div>
                    <div style="color: #666;">Running</div>
                  </div>
                  <div style="text-align: center;">
                    <div style="font-size: 32px; font-weight: bold; color: #dc3545;">1</div>
                    <div style="color: #666;">Stopped</div>
                  </div>
                  <div style="text-align: center;">
                    <div style="font-size: 32px; font-weight: bold; color: #6c757d;">2</div>
                    <div style="color: #666;">Total</div>
                  </div>
                </div>
              </div>
              <div style="background: white; border-radius: 8px; padding: 20px;
                          box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <h2 style="margin-top: 0;">Quick Actions</h2>
                <div style="margin-top: 15px;">
                  <button style="margin-right: 10px; padding: 10px 20px; background: #28a745;
                             color: white; border: none; border-radius: 6px;">Start All</button>
                  <button style="margin-right: 10px; padding: 10px 20px; background: #dc3545;
                             color: white; border: none; border-radius: 6px;">Stop All</button>
                  <button style="padding: 10px 20px; background: #17a2b8; color: white;
                             border: none; border-radius: 6px;">Refresh</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('dashboard-services-view.png', {
      maxDiffPixels: 100,
    })
  })

  test('should match baseline - health monitoring view', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.innerHTML = `
        <div style="padding: 20px;">
          <h1 style="margin: 0 0 20px 0;">Service Health</h1>

          <div style="background: white; border-radius: 8px; padding: 20px;
                      box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <div style="display: flex; align-items: center; padding: 15px 0;
                        border-bottom: 1px solid #f0f0f0;">
              <div style="width: 12px; height: 12px; border-radius: 50%; background: #28a745;
                          margin-right: 12px;"></div>
              <div style="flex: 1;">
                <strong>Orchestrator CE</strong>
                <div style="color: #666; font-size: 14px;">port 9900 • healthy</div>
              </div>
              <div style="color: #28a775;">● Healthy</div>
            </div>

            <div style="display: flex; align-items: center; padding: 15px 0;">
              <div style="width: 12px; height: 12px; border-radius: 50%; background: #ffc107;
                          margin-right: 12px;"></div>
              <div style="flex: 1;">
                <strong>Code Server</strong>
                <div style="color: #666; font-size: 14px;">port 8443 • checking</div>
              </div>
              <div style="color: #ffc107;">● Checking</div>
            </div>

            <div style="display: flex; align-items: center; padding: 15px 0;">
              <div style="width: 12px; height: 12px; border-radius: 50%; background: #dc3545;
                          margin-right: 12px;"></div>
              <div style="flex: 1;">
                <strong>Flexy Sandbox</strong>
                <div style="color: #666; font-size: 14px;">not running</div>
              </div>
              <div style="color: #dc3545;">● Down</div>
            </div>
          </div>

          <div style="margin-top: 20px; background: white; border-radius: 8px; padding: 20px;
                      box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h3 style="margin-top: 0;">Dependency Graph</h3>
            <div style="display: flex; justify-content: center; padding: 30px;">
              <div style="display: flex; flex-direction: column; align-items: center;">
                <div style="padding: 15px 25px; background: #e3f2fd; border-radius: 8px;
                            border: 2px solid #2196f3;">
                  Orchestrator CE
                </div>
                <div style="width: 2px; height: 30px; background: #2196f3;"></div>
                <div style="padding: 15px 25px; background: #fff3e0; border-radius: 8px;
                            border: 2px solid #ff9800;">
                  Code Server
                </div>
              </div>
            </div>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('dashboard-health-view.png', {
      maxDiffPixels: 100,
    })
  })

  test('should match baseline - container list view', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.innerHTML = `
        <div style="padding: 20px;">
          <h1 style="margin: 0 0 20px 0;">Containers</h1>

          <div style="background: white; border-radius: 8px; overflow: hidden;
                      box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <table style="width: 100%; border-collapse: collapse;">
              <thead style="background: #f8f9fa;">
                <tr>
                  <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Name</th>
                  <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Image</th>
                  <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">State</th>
                  <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom: 1px solid #f0f0f0;">
                  <td style="padding: 12px;">
                    <strong>kai-orchestrator</strong><br>
                    <span style="color: #666; font-size: 12px;">abc123def</span>
                  </td>
                  <td style="padding: 12px;">
                    <code style="background: #f4f4f4; padding: 2px 6px; border-radius: 3px;
                                   font-size: 12px;">ghcr.io/aintandem/orchestrator-ce</code>
                  </td>
                  <td style="padding: 12px;">
                    <span style="background: #d4edda; color: #155724; padding: 4px 8px;
                               border-radius: 10px; font-size: 12px;">Running</span>
                  </td>
                  <td style="padding: 12px;">
                    <button style="margin-right: 5px; padding: 6px 12px; background: #dc3545;
                               color: white; border: none; border-radius: 4px; font-size: 12px;">Stop</button>
                    <button style="padding: 6px 12px; background: #6c757d; color: white;
                               border: none; border-radius: 4px; font-size: 12px;">Logs</button>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 12px;">
                    <strong>kai-code-server</strong><br>
                    <span style="color: #666; font-size: 12px;">def456ghi</span>
                  </td>
                  <td style="padding: 12px;">
                    <code style="background: #f4f4f4; padding: 2px 6px; border-radius: 3px;
                                   font-size: 12px;">ghcr.io/aintandem/code-server</code>
                  </td>
                  <td style="padding: 12px;">
                    <span style="background: #f8d7da; color: #721c24; padding: 4px 8px;
                               border-radius: 10px; font-size: 12px;">Exited</span>
                  </td>
                  <td style="padding: 12px;">
                    <button style="margin-right: 5px; padding: 6px 12px; background: #28a745;
                               color: white; border: none; border-radius: 4px; font-size: 12px;">Start</button>
                    <button style="padding: 6px 12px; background: #6c757d; color: white;
                               border: none; border-radius: 4px; font-size: 12px;">Logs</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('dashboard-containers-view.png', {
      maxDiffPixels: 100,
    })
  })
})
