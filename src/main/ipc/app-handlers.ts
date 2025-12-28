/**
 * IPC handlers for app information and update operations
 */

import { ipcMain, app } from 'electron'
import { getConfigStore } from '../config/config-store'

export function registerAppHandlers(): void {
  ipcMain.handle('app:getInfo', async () => {
    return {
      name: app.getName(),
      version: app.getVersion(),
      description: 'AInTandem Desktop — Your local AI sandbox for safe, collaborative building',
      author: 'AInTandem',
      license: 'AGPL-3.0-only',
      homepage: 'https://aintandem.org',
      repository: 'https://github.com/aintandem/ce-desktop'
    }
  })
}
