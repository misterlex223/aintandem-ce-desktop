/**
 * IPC handlers for container operations
 */

import { ipcMain } from 'electron'
import { getContainer } from '../di/service-container'
import type { ContainerConfig } from '../services/container-runtime.interface'

export function registerContainerHandlers(): void {
  const getRuntime = async () => {
    const container = getContainer()
    return await container.resolve('runtime')
  }

  // Container operations
  ipcMain.handle('container:list', async (_event, options) => {
    const runtime = await getRuntime()
    return runtime.listContainers(options)
  })

  ipcMain.handle('container:start', async (_event, config: ContainerConfig) => {
    const runtime = await getRuntime()
    return runtime.startContainer(config)
  })

  ipcMain.handle('container:stop', async (_event, id: string, timeout?: number) => {
    const runtime = await getRuntime()
    return runtime.stopContainer(id, timeout)
  })

  ipcMain.handle('container:remove', async (_event, id: string, force?: boolean) => {
    const runtime = await getRuntime()
    return runtime.removeContainer(id, force)
  })

  ipcMain.handle('container:restart', async (_event, id: string, timeout?: number) => {
    const runtime = await getRuntime()
    return runtime.restartContainer(id, timeout)
  })

  ipcMain.handle('container:inspect', async (_event, id: string) => {
    const runtime = await getRuntime()
    return runtime.inspectContainer(id)
  })

  ipcMain.handle('container:stats', async (_event, id: string) => {
    const runtime = await getRuntime()
    return runtime.getContainerStats(id)
  })

  ipcMain.handle('container:logs', async (_event, id: string, options?: { tail?: number; follow?: boolean }) => {
    const runtime = await getRuntime()
    return runtime.getContainerLogs(id, options)
  })

  // Image operations
  ipcMain.handle('image:list', async () => {
    const runtime = await getRuntime()
    return runtime.listImages()
  })

  ipcMain.handle('image:pull', async (_event, name: string) => {
    const runtime = await getRuntime()
    return runtime.pullImage(name)
  })

  ipcMain.handle('image:exists', async (_event, name: string) => {
    const runtime = await getRuntime()
    return runtime.imageExists(name)
  })

  ipcMain.handle('image:remove', async (_event, id: string, force?: boolean) => {
    const runtime = await getRuntime()
    return runtime.removeImage(id, force)
  })

  // Network operations
  ipcMain.handle('network:list', async () => {
    const runtime = await getRuntime()
    return runtime.listNetworks()
  })

  ipcMain.handle('network:create', async (_event, name: string, options?: { driver?: string; internal?: boolean; attachable?: boolean }) => {
    const runtime = await getRuntime()
    return runtime.createNetwork(name, options)
  })

  ipcMain.handle('network:remove', async (_event, id: string) => {
    const runtime = await getRuntime()
    return runtime.removeNetwork(id)
  })

  // Volume operations
  ipcMain.handle('volume:list', async () => {
    const runtime = await getRuntime()
    return runtime.listVolumes()
  })

  ipcMain.handle('volume:create', async (_event, name: string, options?: { driver?: string; labels?: Record<string, string> }) => {
    const runtime = await getRuntime()
    return runtime.createVolume(name, options)
  })

  ipcMain.handle('volume:remove', async (_event, name: string, force?: boolean) => {
    const runtime = await getRuntime()
    return runtime.removeVolume(name, force)
  })

  // System operations
  ipcMain.handle('system:prune', async (_event, options?: { containers?: boolean; images?: boolean; volumes?: boolean; networks?: boolean }) => {
    const runtime = await getRuntime()
    return runtime.prune(options)
  })
}
