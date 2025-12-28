/**
 * IPC handlers for runtime operations
 *
 * NOTE: These handlers are currently separated from the main index.ts
 * for better organization. They will replace the existing handlers
 * once the migration is complete.
 */

import { ipcMain, app } from 'electron'
import { getContainer } from '../di/service-container'

export function registerRuntimeHandlers(): void {
  ipcMain.handle('runtime:getType', async () => {
    const container = getContainer()
    const manager = await container.resolve('containerManager')
    return manager.getRuntimeType()
  })

  ipcMain.handle('runtime:getSystemInfo', async () => {
    const container = getContainer()
    const manager = await container.resolve('containerManager')
    const runtime = await manager.getRuntime()
    return runtime.getSystemInfo()
  })

  ipcMain.handle('runtime:detectAvailable', async () => {
    const container = getContainer()
    const manager = await container.resolve('containerManager')
    return manager.detectAvailableRuntimes()
  })

  ipcMain.handle('runtime:switch', async (_event, type: 'docker' | 'containerd' | 'lima') => {
    const container = getContainer()
    const manager = await container.resolve('containerManager')
    await manager.switchRuntime(type)
    return manager.getRuntimeType()
  })

  ipcMain.handle('runtime:restart', async () => {
    // Restart the app to apply runtime changes
    app.relaunch()
    app.exit(0)
  })

  ipcMain.handle('runtime:setupBundled', async (event) => {
    try {
      console.log('[Runtime Setup] Starting bundled runtime setup...')
      event.sender.send('runtime:setup-progress', 'Starting runtime setup...')

      const platform = process.platform

      // Determine which runtime to set up
      let runtimeType: 'lima' | 'containerd' | 'docker' = 'docker'
      if (platform === 'darwin') {
        runtimeType = 'lima'
        event.sender.send('runtime:setup-progress', 'Setting up Lima runtime for macOS...')
      } else {
        runtimeType = 'containerd'
        event.sender.send('runtime:setup-progress', 'Setting up containerd runtime...')
      }

      // Import adapters
      const { LimaAdapter } = await import('../services/lima-adapter')

      if (runtimeType === 'lima') {
        const limaAdapter = new LimaAdapter()
        const limaManager = limaAdapter.getLimaManager()

        // Initialize (copy files, extract guestagent)
        event.sender.send('runtime:setup-progress', 'Copying Lima files...')
        await limaManager.initialize((message) => {
          event.sender.send('runtime:setup-progress', message)
        })

        // Start VM
        event.sender.send('runtime:setup-progress', 'Starting Lima VM...')
        await limaManager.start((message) => {
          event.sender.send('runtime:setup-progress', message)
        })

        event.sender.send('runtime:setup-progress', 'Lima runtime setup completed successfully!')
        return { success: true, runtime: 'lima' }
      } else {
        const bundledRuntime = await import('../services/bundled-runtime').then(m => m.getBundledRuntime())

        // Initialize bundled runtime
        event.sender.send('runtime:setup-progress', 'Initializing bundled runtime...')
        await bundledRuntime.initialize((message) => {
          event.sender.send('runtime:setup-progress', message)
        })

        event.sender.send('runtime:setup-progress', 'Containerd runtime setup completed successfully!')
        return { success: true, runtime: 'containerd' }
      }
    } catch (error: any) {
      console.error('[Runtime Setup] Failed:', error)
      event.sender.send('runtime:setup-progress', `Error: ${error.message}`)
      return { success: false, error: error.message }
    }
  })
}
