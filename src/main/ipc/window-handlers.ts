/**
 * IPC handlers for window operations
 */

import { ipcMain } from 'electron'

// Window creation functions - these will be passed in during registration
let openAInTandemWindowFn: (() => Promise<void>) | null = null
let openDashboardWindowFn: (() => Promise<void>) | null = null
let openCodeServerWindowFn: (() => Promise<void>) | null = null

export function registerWindowHandlers(options: {
  openAInTandemWindow: () => Promise<void>
  openDashboardWindow: () => Promise<void>
  openCodeServerWindow: () => Promise<void>
}): void {
  // Store the functions
  openAInTandemWindowFn = options.openAInTandemWindow
  openDashboardWindowFn = options.openDashboardWindow
  openCodeServerWindowFn = options.openCodeServerWindow

  // Register handlers
  ipcMain.handle('open-aintandem-window', async () => {
    if (openAInTandemWindowFn) {
      return openAInTandemWindowFn()
    }
  })

  ipcMain.handle('open-dashboard-window', async () => {
    if (openDashboardWindowFn) {
      return openDashboardWindowFn()
    }
  })

  ipcMain.handle('open-code-server-window', async () => {
    if (openCodeServerWindowFn) {
      return openCodeServerWindowFn()
    }
  })
}

export function unregisterWindowHandlers(): void {
  ipcMain.removeHandler('open-aintandem-window')
  ipcMain.removeHandler('open-dashboard-window')
  ipcMain.removeHandler('open-code-server-window')
  openAInTandemWindowFn = null
  openDashboardWindowFn = null
  openCodeServerWindowFn = null
}
