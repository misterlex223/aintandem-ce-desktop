/**
 * IPC handlers for service operations
 */

import { ipcMain } from 'electron'
import { getContainer } from '../di/service-container'

export function registerServiceHandlers(): void {
  ipcMain.handle('service:initialize', async () => {
    const container = getContainer()
    const serviceManager = await container.resolve('serviceManager')
    await serviceManager.initialize()
  })

  ipcMain.handle('service:getAll', async () => {
    const container = getContainer()
    const serviceManager = await container.resolve('serviceManager')
    return serviceManager.getAllServices()
  })

  ipcMain.handle('service:getStatus', async (_event, serviceName: string) => {
    const container = getContainer()
    const serviceManager = await container.resolve('serviceManager')
    return serviceManager.getServiceStatus(serviceName)
  })

  ipcMain.handle('service:start', async (_event, serviceName: string) => {
    const container = getContainer()
    const serviceManager = await container.resolve('serviceManager')
    return serviceManager.startService(serviceName)
  })

  ipcMain.handle('service:stop', async (_event, serviceName: string) => {
    const container = getContainer()
    const serviceManager = await container.resolve('serviceManager')
    return serviceManager.stopService(serviceName)
  })

  ipcMain.handle('service:restart', async (_event, serviceName: string) => {
    const container = getContainer()
    const serviceManager = await container.resolve('serviceManager')
    return serviceManager.restartService(serviceName)
  })

  ipcMain.handle('service:startAll', async () => {
    const container = getContainer()
    const serviceManager = await container.resolve('serviceManager')
    return serviceManager.startAllServices()
  })

  ipcMain.handle('service:stopAll', async () => {
    const container = getContainer()
    const serviceManager = await container.resolve('serviceManager')
    return serviceManager.stopAllServices()
  })

  ipcMain.handle('service:checkAndDownloadFlexySandboxImage', async () => {
    const container = getContainer()
    const serviceManager = await container.resolve('serviceManager')
    return serviceManager.checkAndDownloadFlexySandboxImage()
  })

  // Image download permission response
  ipcMain.on('image-download-permission-response', async (event, responseId: string, allowed: boolean) => {
    const container = getContainer()
    const runtime = await container.resolve('runtime')
    if (runtime && 'respondToImageDownloadPermission' in runtime) {
      (runtime as any).respondToImageDownloadPermission(responseId, allowed)
    }
  })
}
