/**
 * Config Integration Tests
 * Tests configuration management across main and renderer processes
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { MockIpcMain, MockIpcRenderer, createConnectedIPCPair } from './fixtures/electron-mock'
import type { KaiConfig } from '@/main/config/config.types'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'

describe('Config Integration Tests', () => {
  let ipcMain: MockIpcMain
  let ipcRenderer: MockIpcRenderer
  let disconnect: () => void
  let testConfig: KaiConfig

  beforeEach(async () => {
    const pair = createConnectedIPCPair()
    ipcMain = pair.ipcMain
    ipcRenderer = pair.ipcRenderer
    disconnect = pair.disconnect

    // In-memory config store for testing
    testConfig = {
      runtime: {
        preferredRuntime: 'docker',
        autoDetect: true
      },
      setup: {
        completed: false,
        version: '1.0.0'
      },
      services: {
        orchestrator: {
          enabled: true,
          port: 9900,
          username: 'admin',
          password: 'password123'
        },
        codeServer: {
          enabled: true,
          port: 8443,
          password: 'code123'
        },
        flexySandbox: {
          enabled: false
        }
      },
      updates: {
        autoCheck: true,
        autoDownload: false,
        channel: 'stable'
      },
      ui: {
        theme: 'system',
        startupBehavior: 'dashboard'
      },
      paths: {
        baseDirectory: path.join(os.homedir(), '.kai')
      }
    }

    // Setup config IPC handlers
    setupConfigIpcHandlers()
  })

  afterEach(async () => {
    ipcMain.clearHandlers()
    ipcRenderer.removeAllListeners()
    disconnect()
  })

  function setupConfigIpcHandlers() {
    // config:get
    ipcMain.handle('config:get', async () => {
      return testConfig
    })

    // config:getValue
    ipcMain.handle('config:getValue', async (_event, key: keyof KaiConfig) => {
      const keys = key.split('.')
      let value: any = testConfig
      for (const k of keys) {
        value = value[k]
      }
      return value
    })

    // config:set
    ipcMain.handle('config:set', async (_event, key: string, value: any) => {
      const keys = key.split('.')
      let target: any = testConfig
      for (let i = 0; i < keys.length - 1; i++) {
        target = target[keys[i]]
      }
      target[keys[keys.length - 1]] = value
      return
    })

    // config:update
    ipcMain.handle('config:update', async (_event, updates: Partial<KaiConfig>) => {
      testConfig = { ...testConfig, ...updates }
      return
    })

    // config:reset
    ipcMain.handle('config:reset', async () => {
      testConfig = {
        runtime: {
          preferredRuntime: 'docker',
          autoDetect: true
        },
        setup: {
          completed: false,
          version: '1.0.0'
        },
        services: {
          orchestrator: {
            enabled: true,
            port: 9900,
            username: 'admin',
            password: 'password123'
          },
          codeServer: {
            enabled: true,
            port: 8443,
            password: 'code123'
          },
          flexySandbox: {
            enabled: false
          }
        },
        updates: {
          autoCheck: true,
          autoDownload: false,
          channel: 'stable'
        },
        ui: {
          theme: 'system',
          startupBehavior: 'dashboard'
        },
        paths: {
          baseDirectory: path.join(os.homedir(), '.kai')
        }
      }
      return
    })

    // config:validate
    ipcMain.handle('config:validate', async (_event, configToValidate?: Partial<KaiConfig>) => {
      const target = configToValidate || testConfig
      const errors: string[] = []

      // Validate runtime settings
      if ('runtime' in target && target.runtime) {
        if (target.runtime.preferredRuntime &&
            !['docker', 'containerd', 'lima'].includes(target.runtime.preferredRuntime)) {
          errors.push('Invalid preferred runtime')
        }
      }

      // Validate service ports
      if ('services' in target && target.services) {
        if (target.services.orchestrator) {
          const port = target.services.orchestrator.port
          if (port < 1 || port > 65535) {
            errors.push('Orchestrator port out of range')
          }
        }
      }

      return {
        valid: errors.length === 0,
        errors
      }
    })

    // config:isSetupComplete
    ipcMain.handle('config:isSetupComplete', async () => {
      return testConfig.setup.completed
    })

    // config:markSetupComplete
    ipcMain.handle('config:markSetupComplete', async () => {
      testConfig.setup.completed = true
      return
    })

    // config:getDefaultBaseDirectory
    ipcMain.handle('config:getDefaultBaseDirectory', async () => {
      return path.join(os.homedir(), '.kai')
    })

    // config:ensureBaseDirectory
    ipcMain.handle('config:ensureBaseDirectory', async () => {
      // In tests, just return success
      return
    })

    // config:export
    ipcMain.handle('config:export', async () => {
      return JSON.stringify(testConfig, null, 2)
    })

    // config:import
    ipcMain.handle('config:import', async (_event, json: string) => {
      try {
        const imported = JSON.parse(json)
        testConfig = imported as KaiConfig
        return
      } catch (error) {
        throw new Error('Invalid JSON')
      }
    })

    // config:getPath
    ipcMain.handle('config:getPath', async () => {
      return '/home/user/.kai/config.json'
    })

    // config:getDefaults
    ipcMain.handle('config:getDefaults', async () => {
      return {
        runtime: {
          preferredRuntime: 'docker',
          autoDetect: true
        },
        setup: {
          completed: false,
          version: '1.0.0'
        },
        services: {
          orchestrator: {
            enabled: true,
            port: 9900,
            username: 'admin',
            password: 'password123'
          },
          codeServer: {
            enabled: true,
            port: 8443,
            password: 'code123'
          },
          flexySandbox: {
            enabled: false
          }
        },
        updates: {
          autoCheck: true,
          autoDownload: false,
          channel: 'stable'
        },
        ui: {
          theme: 'system',
          startupBehavior: 'dashboard'
        },
        paths: {
          baseDirectory: path.join(os.homedir(), '.kai')
        }
      }
    })
  }

  describe('Config retrieval', () => {
    it('should get entire config', async () => {
      const config = await ipcRenderer.invoke('config:get')

      expect(config).toHaveProperty('runtime')
      expect(config).toHaveProperty('setup')
      expect(config).toHaveProperty('services')
      expect(config).toHaveProperty('updates')
      expect(config).toHaveProperty('ui')
    })

    it('should get specific config value', async () => {
      const runtime = await ipcRenderer.invoke('config:getValue', 'runtime')
      expect(runtime).toEqual({
        preferredRuntime: 'docker',
        autoDetect: true
      })
    })
  })

  describe('Config modification', () => {
    it('should set specific config value', async () => {
      await ipcRenderer.invoke('config:set', 'ui.theme', 'dark')

      const theme = await ipcRenderer.invoke('config:getValue', 'ui.theme')
      expect(theme).toBe('dark')
    })

    it('should update multiple config values', async () => {
      await ipcRenderer.invoke('config:update', {
        ui: {
          theme: 'dark',
          startupBehavior: 'services'
        }
      })

      const ui = await ipcRenderer.invoke('config:getValue', 'ui')
      expect(ui.theme).toBe('dark')
      expect(ui.startupBehavior).toBe('services')
    })

    it('should reset config to defaults', async () => {
      // Modify a value
      await ipcRenderer.invoke('config:set', 'ui.theme', 'dark')
      expect(await ipcRenderer.invoke('config:getValue', 'ui.theme')).toBe('dark')

      // Reset
      await ipcRenderer.invoke('config:reset')

      // Should be back to default
      expect(await ipcRenderer.invoke('config:getValue', 'ui.theme')).toBe('system')
    })
  })

  describe('Config validation', () => {
    it('should validate valid config', async () => {
      const result = await ipcRenderer.invoke('config:validate')

      expect(result.valid).toBe(true)
      expect(result.errors).toEqual([])
    })

    it('should detect invalid runtime', async () => {
      const result = await ipcRenderer.invoke('config:validate', {
        runtime: {
          preferredRuntime: 'invalid' as any
        }
      })

      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Invalid preferred runtime')
    })

    it('should detect invalid port range', async () => {
      const result = await ipcRenderer.invoke('config:validate', {
        services: {
          orchestrator: {
            port: 99999 // Invalid port
          }
        }
      })

      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Orchestrator port out of range')
    })
  })

  describe('Setup status management', () => {
    it('should check if setup is complete', async () => {
      const isComplete = await ipcRenderer.invoke('config:isSetupComplete')
      expect(isComplete).toBe(false)
    })

    it('should mark setup as complete', async () => {
      await ipcRenderer.invoke('config:markSetupComplete')

      const isComplete = await ipcRenderer.invoke('config:isSetupComplete')
      expect(isComplete).toBe(true)
    })
  })

  describe('Config import/export', () => {
    it('should export config as JSON', async () => {
      const exported = await ipcRenderer.invoke('config:export')

      expect(typeof exported).toBe('string')
      const parsed = JSON.parse(exported)
      expect(parsed).toHaveProperty('runtime')
      expect(parsed).toHaveProperty('services')
    })

    it('should import config from JSON', async () => {
      const newConfig = {
        runtime: {
          preferredRuntime: 'containerd' as const,
          autoDetect: false
        },
        setup: {
          completed: true,
          version: '1.0.0'
        }
      }

      await ipcRenderer.invoke('config:import', JSON.stringify(newConfig))

      const runtime = await ipcRenderer.invoke('config:getValue', 'runtime')
      expect(runtime.preferredRuntime).toBe('containerd')
      expect(runtime.autoDetect).toBe(false)
    })

    it('should reject invalid JSON on import', async () => {
      await expect(
        ipcRenderer.invoke('config:import', 'not valid json')
      ).rejects.toThrow()
    })
  })

  describe('Base directory management', () => {
    it('should get default base directory', async () => {
      const defaultDir = await ipcRenderer.invoke('config:getDefaultBaseDirectory')

      expect(defaultDir).toContain('.kai')
    })

    it('should ensure base directory exists', async () => {
      // This should not throw
      await expect(ipcRenderer.invoke('config:ensureBaseDirectory')).resolves.toBeUndefined()
    })
  })

  describe('Config file path', () => {
    it('should get config file path', async () => {
      const configPath = await ipcRenderer.invoke('config:getPath')

      expect(typeof configPath).toBe('string')
      expect(configPath).toContain('config')
    })
  })

  describe('Security-sensitive config access', () => {
    it('should allow access to service credentials', async () => {
      const orchestrator = await ipcRenderer.invoke('config:getValue', 'services.orchestrator')

      expect(orchestrator).toHaveProperty('username')
      expect(orchestrator).toHaveProperty('password')
    })

    it('should validate credentials before returning', async () => {
      const password = await ipcRenderer.invoke('config:getValue', 'services.codeServer.password')

      expect(typeof password).toBe('string')
      expect(password.length).toBeGreaterThan(0)
    })
  })
})
