/**
 * IPC handlers for update operations
 */

import { ipcMain, autoUpdater } from 'electron'
import { getConfigStore } from '../config/config-store'

export function registerUpdateHandlers(): void {
  autoUpdater.setFeedURL({
    provider: 'github',
    owner: 'aintandem',
    repo: 'ce-desktop',
    releaseType: 'prerelease',
    channel: 'alpha'
  })

  ipcMain.handle('update:check', async () => {
    try {
      await autoUpdater.checkForUpdates()
      return {
        available: autoUpdater.getCurrentVersion() !== autoUpdater.getUpdateInfo()?.version,
        version: autoUpdater.getUpdateInfo()?.version || ''
      }
    } catch (error) {
      console.error('Failed to check for updates:', error)
      return { available: false, version: '' }
    }
  })

  ipcMain.handle('update:download', async () => {
    try {
      await autoUpdater.downloadUpdate()
    } catch (error) {
      console.error('Failed to download update:', error)
      throw error
    }
  })

  ipcMain.handle('update:install', async () => {
    try {
      autoUpdater.quitAndInstall(false, true)
    } catch (error) {
      console.error('Failed to install update:', error)
      throw error
    }
  })

  // Auto-updater events
  autoUpdater.on('checking-for-update', () => {
    mainWindow?.webContents.send('update:checking')
  })

  autoUpdater.on('update-available', (info) => {
    mainWindow?.webContents.send('update:available', {
      version: info.version,
      releaseNotes: info.releaseNotes,
      releaseDate: info.releaseDate
    })
  })

  autoUpdater.on('update-not-available', () => {
    mainWindow?.webContents.send('update:not-available')
  })

  autoUpdater.on('error', (error) => {
    mainWindow?.webContents.send('update:error', error?.message || 'Unknown error')
  })

  autoUpdater.on('download-progress', (progress) => {
    mainWindow?.webContents.send('update:download-progress', {
      percent: progress.percent,
      bytesPerSecond: progress.bytesPerSecond,
      transferred: progress.transferred,
      total: progress.total
    })
  })

  autoUpdater.on('update-downloaded', (info) => {
    mainWindow?.webContents.send('update:downloaded', {
      version: info.version
    })
  })
}

// Keep track of main window for update events
let mainWindow: Electron.BrowserWindow | null = null

export function setMainWindowForUpdates(window: Electron.BrowserWindow): void {
  mainWindow = window
}

export function clearMainWindowForUpdates(): void {
  mainWindow = null
}
