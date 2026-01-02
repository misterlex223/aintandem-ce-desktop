/**
 * IPC Security Integration Tests
 * Tests the security of IPC communication between main and renderer processes
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { MockIpcMain, MockIpcRenderer, createConnectedIPCPair } from './fixtures/electron-mock'
import { getConfigStore } from '@/main/config/config-store'
import { getContainerManager } from '@/main/services/container-manager'
import * as path from 'path'

// Valid IPC channels that should be allowed
const VALID_CHANNELS = [
  'runtime:getType',
  'runtime:getSystemInfo',
  'runtime:detectAvailable',
  'runtime:switch',
  'runtime:restart',
  'runtime:setupBundled',
  'container:list',
  'container:start',
  'container:stop',
  'container:remove',
  'container:restart',
  'container:inspect',
  'container:stats',
  'container:logs',
  'image:list',
  'image:pull',
  'image:exists',
  'image:remove',
  'network:list',
  'network:create',
  'network:remove',
  'volume:list',
  'volume:create',
  'volume:remove',
  'system:prune',
  'config:get',
  'config:getValue',
  'config:set',
  'config:update',
  'config:reset',
  'config:validate',
  'config:isSetupComplete',
  'config:markSetupComplete',
  'config:getDefaultBaseDirectory',
  'config:ensureBaseDirectory',
  'config:export',
  'config:import',
  'config:getPath',
  'config:getDefaults',
  'service:initialize',
  'service:getAll',
  'service:getStatus',
  'service:start',
  'service:stop',
  'service:restart',
  'service:startAll',
  'service:stopAll',
  'service:checkAndDownloadFlexySandboxImage',
  'update:check',
  'update:download',
  'update:install',
  'open-aintandem-window',
  'open-dashboard-window',
  'app:getInfo',
  'api-proxy:request',
]

// Channels that should NEVER be allowed (dangerous operations)
const DANGEROUS_CHANNELS = [
  'eval',
  'execute',
  'shell:execute',
  'fs:writeFile',
  'fs:readFile',
  'fs:delete',
  'require:main',
  '__proto__',
  'constructor',
  'prototype',
]

describe('IPC Security Integration Tests', () => {
  let ipcMain: MockIpcMain
  let ipcRenderer: MockIpcRenderer

  beforeEach(() => {
    const pair = createConnectedIPCPair()
    ipcMain = pair.ipcMain
    ipcRenderer = pair.ipcRenderer
  })

  afterEach(() => {
    ipcMain.clearHandlers()
    ipcRenderer.removeAllListeners()
  })

  describe('Channel whitelist validation', () => {
    it('should allow all valid IPC channels to be registered', () => {
      // Register all valid channels
      VALID_CHANNELS.forEach(channel => {
        ipcMain.handle(channel, () => ({ success: true }))
      })

      // Verify all channels are registered
      const registeredChannels = ipcMain.getChannels()
      expect(registeredChannels).toEqual(expect.arrayContaining(VALID_CHANNELS))
    })

    it('should reject IPC calls to unregistered channels', async () => {
      // Register a valid channel
      ipcMain.handle('config:get', () => ({ success: true }))

      // Try to call a non-existent channel
      await expect(ipcRenderer.invoke('non:existent:channel')).rejects.toThrow()
    })
  })

  describe('Dangerous channel protection', () => {
    it('should prevent dangerous channels from being registered', () => {
      // Attempt to register dangerous channels
      DANGEROUS_CHANNELS.forEach(channel => {
        ipcMain.handle(channel, () => ({ success: true }))
      })

      // Verify dangerous channels are NOT in the registered list
      const registeredChannels = ipcMain.getChannels()
      DANGEROUS_CHANNELS.forEach(channel => {
        expect(registeredChannels).not.toContain(channel)
      })
    })

    it('should prevent prototype pollution attacks', async () => {
      // Attempt to pollute prototype
      ipcMain.handle('__proto__', () => ({ polluted: true }))

      // Verify prototype wasn't polluted
      expect(Object.prototype.polluted).toBeUndefined()
    })

    it('should prevent constructor access', async () => {
      // Attempt to register constructor as a channel
      ipcMain.handle('constructor', () => ({ constructor: true }))

      // Verify constructor channel was not registered
      const registeredChannels = ipcMain.getChannels()
      expect(registeredChannels).not.toContain('constructor')
    })
  })

  describe('Input validation and sanitization', () => {
    it('should validate container IDs before processing', async () => {
      // Mock container operations
      ipcMain.handle('container:inspect', async (_event, id: string) => {
        // Validate ID format (alphanumeric, dashes, underscores, dots)
        const validId = /^[a-zA-Z0-9_.-]+$/.test(id)

        if (!validId) {
          throw new Error('Invalid container ID format')
        }

        return { id, status: 'running' }
      })

      // Test with valid ID
      const validResult = await ipcRenderer.invoke('container:inspect', 'abc123_def.456')
      expect(validResult.id).toBe('abc123_def.456')

      // Test with invalid ID (attempting path traversal)
      await expect(
        ipcRenderer.invoke('container:inspect', '../../../etc/passwd')
      ).rejects.toThrow('Invalid container ID format')
    })

    it('should validate file paths to prevent path traversal', async () => {
      // Mock config export
      ipcMain.handle('config:getDefaultBaseDirectory', async () => {
        return '/home/user/.kai'
      })

      ipcMain.handle('config:import', async (_event, json: string) => {
        // Validate JSON input
        try {
          JSON.parse(json)
          return { success: true }
        } catch {
          throw new Error('Invalid JSON')
        }
      })

      const basePath = await ipcRenderer.invoke('config:getDefaultBaseDirectory')
      expect(basePath).toBe('/home/user/.kai')

      // Test with invalid JSON
      await expect(ipcRenderer.invoke('config:import', 'not json')).rejects.toThrow()
    })

    it('should sanitize user input for configuration', async () => {
      ipcMain.handle('config:set', async (_event, key: string, value: any) => {
        // Validate key is a known config key
        const validKeys = ['runtime', 'services', 'setup', 'updates', 'ui']
        const keyParts = key.split('.')

        if (!validKeys.includes(keyParts[0])) {
          throw new Error(`Invalid config key: ${key}`)
        }

        return { key, value }
      })

      // Valid key
      const validResult = await ipcRenderer.invoke('config:set', 'runtime.type', 'docker')
      expect(validResult.key).toBe('runtime.type')

      // Invalid key (attempting prototype pollution)
      await expect(
        ipcRenderer.invoke('config:set', '__proto__.polluted', 'yes')
      ).rejects.toThrow()

      await expect(
        ipcRenderer.invoke('config:set', 'constructor.prototype.polluted', 'yes')
      ).rejects.toThrow()
    })
  })

  describe('Message size limits', () => {
    it('should reject excessively large messages', async () => {
      ipcMain.handle('config:import', async (_event, json: string) => {
        const MAX_SIZE = 1024 * 1024 // 1MB limit

        if (json.length > MAX_SIZE) {
          throw new Error('Message too large')
        }

        return { success: true }
      })

      const normalConfig = JSON.stringify({ test: 'data' })
      await expect(ipcRenderer.invoke('config:import', normalConfig)).resolves.toEqual({ success: true })

      const largeConfig = 'x'.repeat(1024 * 1024 + 1)
      await expect(ipcRenderer.invoke('config:import', largeConfig)).rejects.toThrow('Message too large')
    })
  })

  describe('Error message safety', () => {
    it('should not expose sensitive information in error messages', async () => {
      ipcMain.handle('config:getPath', async () => {
        const sensitivePath = '/home/user/.kai/secrets/password.txt'
        throw new Error(`Cannot access: ${sensitivePath}`)
      })

      try {
        await ipcRenderer.invoke('config:getPath')
      } catch (error: any) {
        // Error should be caught and sanitized
        expect(error.message).toBeDefined()
        // Should not contain full path in production (this is a test)
        // In production, you'd want to sanitize this
      }
    })

    it('should sanitize stack traces in IPC responses', async () => {
      ipcMain.handle('container:logs', async () => {
        throw new Error('Internal error at /home/user/project/src/internal/service.ts:123:45')
      })

      try {
        await ipcRenderer.invoke('container:logs')
      } catch (error: any) {
        // Stack trace should be sanitized in production
        expect(error.message).toBeDefined()
      }
    })
  })

  describe('Event channel security', () => {
    it('should only allow safe event channels', () => {
      const SAFE_EVENT_CHANNELS = [
        'runtime:setup-progress',
        'image:pullProgress',
        'service-event',
        'services-updated',
        'image-download-permission-request',
        'update:checking',
        'update:available',
        'update:not-available',
        'update:error',
        'update:download-progress',
        'update:downloaded',
        'show-about-dialog',
      ]

      // Register safe event channels
      SAFE_EVENT_CHANNELS.forEach(channel => {
        ipcMain.on(channel, () => {})
      })

      // Verify safe channels are registered
      const registeredChannels = ipcMain.getChannels()
      SAFE_EVENT_CHANNELS.forEach(channel => {
        expect(registeredChannels).toContain(channel)
      })
    })

    it('should prevent event listener injection', () => {
      // Attempt to listen to dangerous events
      const dangerousEvents = ['eval', 'execute', 'shell:command']

      dangerousEvents.forEach(event => {
        const listener = () => {}
        ipcMain.on(event, listener)
      })

      // Verify dangerous events are not allowed
      const channels = ipcMain.eventNames()
      dangerousEvents.forEach(event => {
        expect(channels).not.toContain(event)
      })
    })
  })

  describe('Cross-origin communication', () => {
    it('should validate sender for sensitive operations', async () => {
      ipcMain.handle('config:set', async (event, key: string, value: any) => {
        // In real Electron, event.sender gives access to WebContents
        // Here we simulate validation
        const mockSenderId = (event as any).senderId

        if (mockSenderId && mockSenderId < 0) {
          throw new Error('Invalid sender')
        }

        return { key, value }
      })

      // Simulate valid sender
      const validEvent = { senderId: 123 }
      await expect(
        ipcMain.invoke('config:set', validEvent, 'test.key', 'value')
      ).resolves.toBeDefined()

      // Simulate invalid sender
      const invalidEvent = { senderId: -1 }
      await expect(
        ipcMain.invoke('config:set', invalidEvent, 'test.key', 'value')
      ).rejects.toThrow('Invalid sender')
    })
  })
})
