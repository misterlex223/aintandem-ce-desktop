/**
 * Window Manager
 *
 * Centralized window management for the AInTandem Desktop application.
 * Provides a clean API for creating and managing different window types.
 */

import { BrowserWindow, app } from 'electron'
import * as path from 'path'
import { getConfigStore } from '../config/config-store'

/**
 * Window type enumeration
 */
export enum WindowType {
  MAIN = 'main',
  DASHBOARD = 'dashboard',
  AINTANDEM = 'aintandem',
  CODE_SERVER = 'code-server'
}

/**
 * Window configuration interface
 */
export interface WindowConfig {
  type: WindowType
  title: string
  width: number
  height: number
  resizable?: boolean
  center?: boolean
  show?: boolean
  backgroundColor?: string
  webPreferences?: Electron.WebPreferences
}

/**
 * Window Manager class
 */
export class WindowManager {
  private windows = new Map<WindowType, Map<string, BrowserWindow>>()
  private mainWindow: BrowserWindow | null = null
  private dashboardWindow: BrowserWindow | null = null
  private aintandemWindowCount = 0

  /**
   * Get the main window (singleton)
   */
  getMainWindow(): BrowserWindow | null {
    return this.mainWindow
  }

  /**
   * Set the main window
   */
  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window
    this.trackWindow(WindowType.MAIN, 'main', window)
  }

  /**
   * Get the dashboard window (singleton)
   */
  getDashboardWindow(): BrowserWindow | null {
    return this.dashboardWindow
  }

  /**
   * Create or show the dashboard window (singleton)
   */
  async showDashboardWindow(): Promise<BrowserWindow> {
    if (this.dashboardWindow && !this.dashboardWindow.isDestroyed()) {
      this.dashboardWindow.focus()
      return this.dashboardWindow
    }

    const config = await this.getConfig()
    const windowConfig: WindowConfig = {
      type: WindowType.DASHBOARD,
      title: 'AInTandem Dashboard',
      width: 1200,
      height: 800,
      resizable: true,
      center: true,
      show: false,
      backgroundColor: '#1e1e1e',
      webPreferences: {
        preload: path.join(__dirname, '../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    }

    this.dashboardWindow = await this.createWindow(windowConfig)
    this.trackWindow(WindowType.DASHBOARD, 'dashboard', this.dashboardWindow)

    return this.dashboardWindow
  }

  /**
   * Create a new AInTandem window (multiple instances allowed)
   */
  async createAInTandemWindow(): Promise<BrowserWindow> {
    const config = await this.getConfig()
    const windowConfig: WindowConfig = {
      type: WindowType.AINTANDEM,
      title: 'AInTandem',
      width: 1400,
      height: 900,
      resizable: true,
      center: true,
      show: false,
      backgroundColor: '#1e1e1e',
      webPreferences: {
        preload: path.join(__dirname, '../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        additionalArguments: [`--aintandem-window-id=${this.aintandemWindowCount}`]
      }
    }

    const window = await this.createWindow(windowConfig)
    this.aintandemWindowCount++
    this.trackWindow(WindowType.AINTANDEM, `${this.aintandemWindowCount}`, window)

    // Decrement counter when window closes
    window.on('closed', () => {
      this.aintandemWindowCount = Math.max(0, this.aintandemWindowCount - 1)
    })

    return window
  }

  /**
   * Create a new Code Server window (multiple instances allowed)
   */
  async createCodeServerWindow(): Promise<BrowserWindow> {
    const config = await this.getConfig()
    const windowConfig: WindowConfig = {
      type: WindowType.CODE_SERVER,
      title: 'AInTandem Code Server',
      width: 1400,
      height: 900,
      resizable: true,
      center: true,
      show: false,
      backgroundColor: '#1e1e1e',
      webPreferences: {
        preload: path.join(__dirname, '../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    }

    const window = await this.createWindow(windowConfig)
    const windowId = Date.now().toString()
    this.trackWindow(WindowType.CODE_SERVER, windowId, window)

    return window
  }

  /**
   * Create a window with the given configuration
   */
  private async createWindow(config: WindowConfig): Promise<BrowserWindow> {
    const window = new BrowserWindow({
      width: config.width,
      height: config.height,
      resizable: config.resizable ?? true,
      center: config.center ?? false,
      show: config.show ?? false,
      backgroundColor: config.backgroundColor,
      title: config.title,
      webPreferences: {
        preload: config.webPreferences?.preload || path.join(__dirname, '../preload/index.js'),
        contextIsolation: config.webPreferences?.contextIsolation ?? true,
        nodeIntegration: config.webPreferences?.nodeIntegration ?? false,
        sandbox: config.webPreferences?.sandbox ?? true,
        ...config.webPreferences
      }
    })

    // Load the appropriate URL based on window type
    if (config.type === WindowType.DASHBOARD) {
      window.loadFile(path.join(__dirname, '../renderer/index.html'), {
        hash: '/dashboard'
      })
    } else if (config.type === WindowType.AINTANDEM) {
      const appConfig = await this.getConfig()
      const frontendUrl = appConfig.frontendUrl || 'https://console.aintandem.org'
      window.loadURL(frontendUrl)
    } else if (config.type === WindowType.CODE_SERVER) {
      const appConfig = await this.getConfig()
      const codeServerPort = appConfig.services.codeServer.port || 8443
      window.loadURL(`http://localhost:${codeServerPort}`)
    }

    // Show window when ready
    window.once('ready-to-show', () => {
      window.show()
    })

    // DevTools in development
    if (process.env.NODE_ENV === 'development') {
      window.webContents.openDevTools()
    }

    return window
  }

  /**
   * Track a window for cleanup
   */
  private trackWindow(type: WindowType, id: string, window: BrowserWindow): void {
    if (!this.windows.has(type)) {
      this.windows.set(type, new Map())
    }
    this.windows.get(type)!.set(id, window)

    // Clean up when window is closed
    window.on('closed', () => {
      const typeWindows = this.windows.get(type)
      if (typeWindows) {
        typeWindows.delete(id)
        if (typeWindows.size === 0) {
          this.windows.delete(type)
        }
      }
    })
  }

  /**
   * Get all windows of a specific type
   */
  getWindowsByType(type: WindowType): BrowserWindow[] {
    const typeWindows = this.windows.get(type)
    return typeWindows ? Array.from(typeWindows.values()) : []
  }

  /**
   * Close all windows of a specific type
   */
  closeWindowsByType(type: WindowType): void {
    const windows = this.getWindowsByType(type)
    for (const window of windows) {
      if (!window.isDestroyed()) {
        window.close()
      }
    }
  }

  /**
   * Close all windows except main window
   */
  closeAllNonMainWindow(): void {
    for (const [type, typeWindows] of this.windows.entries()) {
      if (type !== WindowType.MAIN) {
        for (const window of typeWindows.values()) {
          if (!window.isDestroyed()) {
            window.close()
          }
        }
      }
    }
  }

  /**
   * Get the total number of open windows
   */
  getOpenWindowCount(): number {
    let count = 0
    for (const typeWindows of this.windows.values()) {
      count += typeWindows.size
    }
    return count
  }

  /**
   * Focus the first window of a specific type
   */
  focusWindow(type: WindowType): boolean {
    const windows = this.getWindowsByType(type)
    if (windows.length > 0) {
      windows[0].focus()
      return true
    }
    return false
  }

  /**
   * Get configuration
   */
  private async getConfig() {
    return await (await getConfigStore()).getConfig()
  }

  /**
   * Clean up all windows
   */
  destroyAll(): void {
    for (const typeWindows of this.windows.values()) {
      for (const window of typeWindows.values()) {
        if (!window.isDestroyed()) {
          window.destroy()
        }
      }
    }
    this.windows.clear()
    this.mainWindow = null
    this.dashboardWindow = null
    this.aintandemWindowCount = 0
  }
}

// Global window manager instance
let globalWindowManager: WindowManager | null = null

/**
 * Get the global window manager
 */
export function getWindowManager(): WindowManager {
  if (!globalWindowManager) {
    globalWindowManager = new WindowManager()
  }
  return globalWindowManager
}

/**
 * Reset the global window manager (useful for testing)
 */
export function resetWindowManager(): void {
  if (globalWindowManager) {
    globalWindowManager.destroyAll()
  }
  globalWindowManager = null
}
