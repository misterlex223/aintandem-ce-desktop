/**
 * IPC handlers for configuration operations
 */

import { ipcMain } from 'electron'
import { getContainer } from '../di/service-container'
import type { KaiConfig, ConfigValidationResult } from '../config/config.types'

export function registerConfigHandlers(): void {
  ipcMain.handle('config:get', async () => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    return store.getConfig()
  })

  ipcMain.handle('config:getValue', async (_event, key: keyof KaiConfig) => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    return store.get(key)
  })

  ipcMain.handle('config:set', async (_event, key: keyof KaiConfig, value: any) => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    store.set(key, value)
  })

  ipcMain.handle('config:update', async (_event, updates: Partial<KaiConfig>) => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    store.update(updates)
  })

  ipcMain.handle('config:reset', async () => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    store.reset()
  })

  ipcMain.handle('config:validate', async (_event, config?: Partial<KaiConfig>) => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    return store.validate(config)
  })

  ipcMain.handle('config:isSetupComplete', async () => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    return store.isSetupComplete()
  })

  ipcMain.handle('config:markSetupComplete', async () => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    store.markSetupComplete()
  })

  ipcMain.handle('config:getDefaultBaseDirectory', async () => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    return store.getDefaultBaseDirectory()
  })

  ipcMain.handle('config:ensureBaseDirectory', async () => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    return store.ensureBaseDirectory()
  })

  ipcMain.handle('config:export', async () => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    return store.export()
  })

  ipcMain.handle('config:import', async (_event, json: string) => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    store.import(json)
  })

  ipcMain.handle('config:getPath', async () => {
    const container = getContainer()
    const store = await container.resolve('configStore')
    return store.getConfigPath()
  })

  ipcMain.handle('config:getDefaults', async () => {
    const { defaultConfig } = await import('../config/config.types')
    return defaultConfig
  })
}
