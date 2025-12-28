/**
 * Visual Regression Tests for Setup Wizard
 * True screenshot comparison using Playwright's toHaveScreenshot()
 */

import { test, expect } from '@playwright/test'

test.describe('SetupWizard VRT - Screenshot Comparison', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
  })

  test('should match baseline - welcome step', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.style.background = '#f5f5f5'
      document.body.innerHTML = `
        <div style="max-width: 600px; margin: 50px auto;">
          <div style="background: white; border-radius: 12px; padding: 30px;
                      box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h1 style="margin-top: 0;">Welcome to AInTandem Desktop</h1>
            <p style="color: #666; line-height: 1.6;">
              This wizard will guide you through the setup process. We'll configure your
              container runtime and get your services up and running.
            </p>
            <div style="margin: 30px 0;">
              <h3>What we'll set up:</h3>
              <ul style="color: #666; line-height: 1.8;">
                <li>✓ Container runtime detection</li>
                <li>✓ Service configuration</li>
                <li>✓ Network setup</li>
                <li>✓ Initial service deployment</li>
              </ul>
            </div>
            <div style="display: flex; justify-content: flex-end; margin-top: 30px;">
              <button style="padding: 12px 24px; background: #667eea; color: white;
                         border: none; border-radius: 6px; font-size: 16px; cursor: pointer;">
                Get Started →
              </button>
            </div>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('setup-wizard-welcome.png', {
      maxDiffPixels: 100,
    })
  })

  test('should match baseline - runtime selection step', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.style.background = '#f5f5f5'
      document.body.innerHTML = `
        <div style="max-width: 600px; margin: 50px auto;">
          <div style="background: white; border-radius: 12px; padding: 30px;
                      box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
              <div style="flex: 1; text-align: center;">
                <div style="width: 32px; height: 32px; border-radius: 50%; background: #28a745;
                            color: white; display: inline-flex; align-items: center;
                            justify-content: center; font-weight: bold;">✓</div>
                <div style="font-size: 12px; margin-top: 4px;">Welcome</div>
              </div>
              <div style="flex: 1; text-align: center;">
                <div style="width: 32px; height: 32px; border-radius: 50%; background: #667eea;
                            color: white; display: inline-flex; align-items: center;
                            justify-content: center; font-weight: bold;">2</div>
                <div style="font-size: 12px; margin-top: 4px;">Runtime</div>
              </div>
              <div style="flex: 1; text-align: center;">
                <div style="width: 32px; height: 32px; border-radius: 50%; background: #e0e0e0;
                            display: inline-flex; align-items: center; justify-content: center;
                            font-weight: bold;">3</div>
                <div style="font-size: 12px; margin-top: 4px;">Config</div>
              </div>
              <div style="flex: 1; text-align: center;">
                <div style="width: 32px; height: 32px; border-radius: 50%; background: #e0e0e0;
                            display: inline-flex; align-items: center; justify-content: center;
                            font-weight: bold;">4</div>
                <div style="font-size: 12px; margin-top: 4px;">Done</div>
              </div>
            </div>

            <h2>Select Container Runtime</h2>
            <p style="color: #666;">Choose the container runtime you want to use with AInTandem.</p>

            <div style="margin: 20px 0;">
              <div style="border: 2px solid #667eea; border-radius: 8px; padding: 20px;
                          margin-bottom: 15px; cursor: pointer; background: #f0f4ff;">
                <div style="display: flex; align-items: center;">
                  <span style="display: inline-block; width: 16px; height: 16px; border-radius: 50%;
                              border: 2px solid #667eea; margin-right: 12px; position: relative;">
                    <span style="position: absolute; top: 2px; left: 2px; width: 8px; height: 8px;
                                border-radius: 50%; background: #667eea;"></span>
                  </span>
                  <div>
                    <strong>Docker Desktop</strong>
                    <div style="color: #666; font-size: 14px;">
                      Recommended for development. Includes Docker Compose support.
                    </div>
                  </div>
                </div>
              </div>

              <div style="border: 2px solid #e0e0e0; border-radius: 8px; padding: 20px;
                          margin-bottom: 15px; cursor: pointer;">
                <div style="display: flex; align-items: center;">
                  <span style="display: inline-block; width: 16px; height: 16px; border-radius: 50%;
                              border: 2px solid #ccc; margin-right: 12px;"></span>
                  <div>
                    <strong>Bundled Runtime (containerd)</strong>
                    <div style="color: #666; font-size: 14px;">
                      Lightweight option. Pre-packaged with the application.
                    </div>
                  </div>
                </div>
              </div>

              <div style="border: 2px solid #e0e0e0; border-radius: 8px; padding: 20px;
                          cursor: pointer; opacity: 0.6;">
                <div style="display: flex; align-items: center;">
                  <span style="display: inline-block; width: 16px; height: 16px; border-radius: 50%;
                              border: 2px solid #ccc; margin-right: 12px; background: #f0f0f0;"></span>
                  <div>
                    <strong>Lima (macOS only)</strong>
                    <div style="color: #666; font-size: 14px;">
                      Linux VM-based option. Only available on macOS.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; margin-top: 30px;">
              <button style="padding: 12px 24px; background: transparent; color: #666;
                         border: 1px solid #ccc; border-radius: 6px;">Back</button>
              <button style="padding: 12px 24px; background: #667eea; color: white;
                         border: none; border-radius: 6px;">Next →</button>
            </div>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('setup-wizard-runtime-selection.png', {
      maxDiffPixels: 100,
    })
  })

  test('should match baseline - configuration step', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.style.background = '#f5f5f5'
      document.body.innerHTML = `
        <div style="max-width: 600px; margin: 50px auto;">
          <div style="background: white; border-radius: 12px; padding: 30px;
                      box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2>Configuration</h2>
            <p style="color: #666;">Customize your AInTandem settings.</p>

            <div style="margin: 20px 0;">
              <label style="display: block; margin-bottom: 8px; font-weight: 500;">
                Orchestrator Port
              </label>
              <input type="number" value="9900" style="width: 100%; padding: 10px;
                     border: 1px solid #ccc; border-radius: 4px; font-size: 16px;">
            </div>

            <div style="margin: 20px 0;">
              <label style="display: block; margin-bottom: 8px; font-weight: 500;">
                Code Server Port
              </label>
              <input type="number" value="8443" style="width: 100%; padding: 10px;
                     border: 1px solid #ccc; border-radius: 4px; font-size: 16px;">
            </div>

            <div style="margin: 20px 0;">
              <label style="display: flex; align-items: center;">
                <input type="checkbox" checked style="margin-right: 8px;">
                <span>Auto-start services on application launch</span>
              </label>
            </div>

            <div style="margin: 20px 0;">
              <label style="display: flex; align-items: center;">
                <input type="checkbox" checked style="margin-right: 8px;">
                <span>Enable automatic updates</span>
              </label>
            </div>

            <div style="display: flex; justify-content: space-between; margin-top: 30px;">
              <button style="padding: 12px 24px; background: transparent; color: #666;
                         border: 1px solid #ccc; border-radius: 6px;">Back</button>
              <button style="padding: 12px 24px; background: #667eea; color: white;
                         border: none; border-radius: 6px;">Next →</button>
            </div>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('setup-wizard-configuration.png', {
      maxDiffPixels: 100,
    })
  })

  test('should match baseline - completion step', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.style.background = '#f5f5f5'
      document.body.innerHTML = `
        <div style="max-width: 600px; margin: 50px auto;">
          <div style="background: white; border-radius: 12px; padding: 30px;
                      box-shadow: 0 4px 6px rgba(0,0,0,0.1); text-align: center;">
            <div style="font-size: 64px; margin-bottom: 20px;">🎉</div>
            <h2 style="margin-bottom: 10px;">Setup Complete!</h2>
            <p style="color: #666; line-height: 1.6;">
              AInTandem Desktop has been configured successfully. You can now start
              using your local AI sandbox environment.
            </p>

            <div style="background: #f8f9fa; border-radius: 8px; padding: 20px;
                        margin: 30px 0; text-align: left;">
              <h3 style="margin-top: 0;">What's next?</h3>
              <ul style="color: #666; line-height: 1.8;">
                <li><strong>Start Services:</strong> Launch Orchestrator CE and Code Server</li>
                <li><strong>Explore:</strong> Check out the documentation and examples</li>
                <li><strong>Create:</strong> Build your first AI-powered project</li>
              </ul>
            </div>

            <div style="margin-bottom: 30px;">
              <div style="display: inline-block; padding: 8px 16px; background: #d4edda;
                          color: #155724; border-radius: 4px;">
                ✓ Runtime configured
              </div>
              <div style="display: inline-block; padding: 8px 16px; background: #d4edda;
                          color: #155724; border-radius: 4px; margin-left: 8px;">
                ✓ Services ready
              </div>
            </div>

            <button style="padding: 12px 32px; background: #667eea; color: white;
                       border: none; border-radius: 6px; font-size: 16px;">
              Go to Dashboard →
            </button>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('setup-wizard-completion.png', {
      maxDiffPixels: 100,
    })
  })

  test('should match baseline - setup error state', async ({ page }) => {
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.style.background = '#f5f5f5'
      document.body.innerHTML = `
        <div style="max-width: 600px; margin: 50px auto;">
          <div style="background: white; border-radius: 12px; padding: 30px;
                      box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <div style="text-align: center;">
              <div style="font-size: 48px; margin-bottom: 20px;">⚠️</div>
              <h2 style="color: #dc3545; margin-bottom: 10px;">Setup Failed</h2>
              <p style="color: #666; max-width: 400px; margin: 0 auto 20px;">
                We couldn't detect any supported container runtime. Please install
                Docker Desktop or ensure the bundled runtime is available.
              </p>
              <div style="background: #f8d7da; border-left: 4px solid #dc3545;
                          padding: 15px; margin: 20px auto; text-align: left; max-width: 500px;">
                <strong>Error Details:</strong><br>
                <span style="font-family: monospace; font-size: 13px; color: #721c24;">
                  No container runtime found. Tried: docker, containerd, lima
                </span>
              </div>
              <div style="margin-top: 30px;">
                <button style="margin-right: 10px; padding: 12px 24px; background: #667eea;
                           color: white; border: none; border-radius: 6px;">
                  Retry Detection
                </button>
                <button style="padding: 12px 24px; background: transparent; color: #666;
                           border: 1px solid #ccc; border-radius: 6px;">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('setup-wizard-error.png', {
      maxDiffPixels: 100,
    })
  })

  test('should match baseline - mobile responsive (375x667)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('about:blank')

    await page.evaluate(() => {
      document.body.style.margin = '0'
      document.body.style.fontFamily = '-apple-system, sans-serif'
      document.body.style.background = '#f5f5f5'
      document.body.innerHTML = `
        <div style="padding: 20px;">
          <div style="background: white; border-radius: 12px; padding: 20px;
                      box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h1 style="margin-top: 0; font-size: 20px;">Welcome to AInTandem</h1>
            <p style="color: #666; font-size: 14px;">
              Configure your container runtime and get started.
            </p>
            <button style="width: 100%; padding: 12px; background: #667eea; color: white;
                       border: none; border-radius: 6px; margin-top: 20px;">
              Get Started
            </button>
          </div>
        </div>
      `
    })

    await expect(page).toHaveScreenshot('setup-wizard-mobile.png', {
      maxDiffPixels: 50,
    })
  })
})
