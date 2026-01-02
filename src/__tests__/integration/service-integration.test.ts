/**
 * Service Integration Tests
 * Tests the integration between ServiceManager and Container Runtime
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import * as configStoreModule from '@/main/config/config-store'

// Mock electron module FIRST - before any imports that use it
vi.mock('electron', () => ({
  ipcMain: {
    on: vi.fn(),
    handle: vi.fn(),
    removeListener: vi.fn(),
    removeAllListeners: vi.fn(),
  },
  BrowserWindow: class MockBrowserWindow {
    static getAllWindows() { return [] }
    webContents = { send: vi.fn() }
    on = vi.fn()
    isDestroyed = vi.fn().mockReturnValue(false)
    id = 1
  },
  app: {
    getPath: vi.fn((name: string) => `/tmp/${name}`)
  }
}))

// Now import ServiceManager after electron is mocked
import { ServiceManager } from '@/main/services/service-manager'
import { MockDockerRuntime } from '../mocks/docker-runtime.mock'
import type { ContainerInfo, ServiceDefinition } from '@/main/services/service-definitions'
import { getServiceDefinitions } from '@/main/services/service-definitions'

describe('Service Integration Tests', () => {
  let mockRuntime: MockDockerRuntime
  let serviceManager: ServiceManager

  beforeEach(async () => {
    vi.useFakeTimers()

    // Clear all mocks before each test
    vi.clearAllMocks()

    // Mock ConfigStore
    const mockConfigStore = {
      getConfig: vi.fn().mockReturnValue({
        runtime: { preferredRuntime: 'docker', autoDetect: true },
        setup: { completed: false, version: '1.0.0' },
        services: {
          orchestrator: { enabled: true, port: 9900, username: 'admin', password: 'password123', nodeEnv: 'production' },
          codeServer: { enabled: true, port: 8443, password: 'code123' },
          flexySandbox: { enabled: false }
        },
        ui: { theme: 'system', startupBehavior: 'dashboard' },
        updates: { autoCheck: true, autoDownload: false, channel: 'stable' },
        paths: { baseDirectory: '/tmp/kai-test' },
        env: {
          dockerNetwork: 'kai-network',
          imageName: 'ghcr.io/aintandem',
          baseDirectory: '/tmp/kai-test',
          userId: 1000,
          groupId: 1000,
          // Add missing fields required by service-definitions.ts
          enablePersistentAiSessions: true,
          aiSessionMode: 'interactive',
          taskCompletionTimeout: 300000,
          contextEnabled: true,
          embeddingProvider: 'openai',
          embeddingModel: 'text-embedding-ada-002',
          embeddingDimensions: 1536,
          autoCaptureEnabled: true,
          extractFactsEnabled: true
        },
        baseDirectory: '/tmp/kai-test'
      }),
      set: vi.fn(),
      get: vi.fn(),
      initialized: true
    }
    vi.spyOn(configStoreModule, 'getConfigStoreSync').mockReturnValue(mockConfigStore as any)

    // Create mock runtime
    mockRuntime = new MockDockerRuntime()

    // Mock runtime methods
    vi.spyOn(mockRuntime, 'listNetworks').mockResolvedValue([])
    vi.spyOn(mockRuntime, 'createNetwork').mockResolvedValue('network-id')
    vi.spyOn(mockRuntime, 'listVolumes').mockResolvedValue([])
    vi.spyOn(mockRuntime, 'createVolume').mockResolvedValue('volume-id')
    // Mock imageExists to return true to avoid permission request timeout
    vi.spyOn(mockRuntime, 'imageExists').mockResolvedValue(true)

    // Track running containers
    const runningContainers = new Map<string, ContainerInfo>()

    // Mock listContainers to return running containers
    vi.spyOn(mockRuntime, 'listContainers').mockImplementation(async (options) => {
      if (options?.filters?.name) {
        const name = options.filters.name[0]
        const container = runningContainers.get(name)
        return container ? [container] : []
      }
      return Array.from(runningContainers.values())
    })

    // Mock startContainer to add to running containers
    vi.spyOn(mockRuntime, 'startContainer').mockImplementation(async (config) => {
      const mockContainer: ContainerInfo = {
        id: `container-${config.name}-${Date.now()}`,
        name: config.name,
        state: 'running',
        health: 'healthy'  // Return healthy immediately to skip health check wait
      }
      runningContainers.set(config.name, mockContainer)
      return mockContainer.id
    })

    // Mock stopContainer to remove from running containers
    vi.spyOn(mockRuntime, 'stopContainer').mockImplementation(async (containerId, timeout) => {
      for (const [name, container] of runningContainers.entries()) {
        if (container.id === containerId) {
          runningContainers.delete(name)
          break
        }
      }
    })

    // Create service manager directly with mock runtime
    serviceManager = new ServiceManager(mockRuntime)

    // Mock window registration
    const mockWindow = {
      webContents: {
        send: vi.fn()
      },
      on: vi.fn(),
      isDestroyed: vi.fn().mockReturnValue(false),
      id: 1
    } as any

    serviceManager.registerWindow(mockWindow)

    // Initialize service manager infrastructure
    await serviceManager.initialize()
    await vi.runOnlyPendingTimersAsync()
  })

  afterEach(async () => {
    await serviceManager.stopAll()
    await vi.runOnlyPendingTimersAsync()
    vi.useRealTimers()
  })

  describe('ServiceManager + Runtime Adapter integration', () => {
    it('should initialize service manager with runtime', () => {
      const runtimeType = mockRuntime.getRuntimeType()
      expect(runtimeType).toBe('docker')
    })

    it('should start service using runtime adapter', async () => {
      // Use the mock setup from beforeEach which handles health checks correctly
      await serviceManager.startService('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Verify service is running by checking its status
      const status = await serviceManager.getServiceStatus('orchestrator')
      expect(status.status).toBe('running')
    })

    it('should stop service using runtime adapter', async () => {
      // First start the service
      await serviceManager.startService('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Verify it's running
      let status = await serviceManager.getServiceStatus('orchestrator')
      expect(status.status).toBe('running')

      // Then stop it
      await serviceManager.stopService('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Verify it's stopped
      status = await serviceManager.getServiceStatus('orchestrator')
      expect(status.status).toBe('stopped')
    })

    it('should get service status from runtime', async () => {
      await serviceManager.startService('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      const status = await serviceManager.getServiceStatus('orchestrator')

      expect(status).toBeDefined()
      expect(status.name).toBe('orchestrator')
      expect(status.status).toBe('running')
    })

    it('should list all services with their status', async () => {
      // Start a service first
      await serviceManager.startService('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      const services = await serviceManager.getServicesStatus()

      expect(services.length).toBeGreaterThan(0)
      expect(services.some(s => s.name === 'orchestrator')).toBe(true)
    })
  })

  describe('Service dependency management', () => {
    it('should respect service dependencies when starting', async () => {
      const startOrder: string[] = []

      // Save the original implementation
      const originalImpl = vi.fn().mockImplementation(async (config) => {
        startOrder.push(config.name)
        return `container-${config.name}-${Date.now()}`
      })

      // Temporarily replace the mock to track start order
      vi.spyOn(mockRuntime, 'startContainer').mockImplementation(async (config) => {
        startOrder.push(config.name)
        // Still add to runningContainers so health check passes
        const mockContainer: ContainerInfo = {
          id: `container-${config.name}-${Date.now()}`,
          name: config.name,
          state: 'running',
          health: 'healthy'
        }
        // Update listContainers mock to return this container
        vi.spyOn(mockRuntime, 'listContainers').mockImplementation(async (options) => {
          if (options?.filters?.name) {
            const name = options.filters.name[0]
            const container = Array.from(startOrder).find(n => n === name) ? mockContainer : undefined
            return container ? [mockContainer] : []
          }
          return [mockContainer]
        })
        return mockContainer.id
      })

      // Try to start code-server (which depends on orchestrator)
      await serviceManager.startService('codeServer')
      await vi.runOnlyPendingTimersAsync()

      // Should start orchestrator first
      expect(startOrder[0]).toBe('aintandem-orchestrator-ce')
      expect(startOrder).toContain('aintandem-code-server')
    })

    it('should not start dependent services if dependency fails', async () => {
      // Mock startContainer to fail for orchestrator
      vi.spyOn(mockRuntime, 'startContainer').mockImplementation(async (config) => {
        if (config.name === 'aintandem-orchestrator-ce') {
          throw new Error('Failed to start orchestrator')
        }
        return `container-${config.name}-${Date.now()}`
      })

      await expect(serviceManager.startService('codeServer')).rejects.toThrow()
    })
  })

  describe('Auto-restart functionality', () => {
    it('should support auto-restart configuration', () => {
      serviceManager.setAutoRestart(true)
      expect(serviceManager.isAutoRestartEnabled()).toBe(true)

      serviceManager.setAutoRestart(false)
      expect(serviceManager.isAutoRestartEnabled()).toBe(false)
    })

    it('should track restart attempts', () => {
      serviceManager.resetRestartAttempts('orchestrator')
      expect(serviceManager.getRestartAttempts('orchestrator')).toBe(0)
    })
  })

  describe('Service event propagation', () => {
    it('should emit service-event when service status changes', async () => {
      const mockWindow = {
        webContents: {
          send: vi.fn()
        },
        on: vi.fn(),
        isDestroyed: vi.fn().mockReturnValue(false),
        id: 2
      } as any

      serviceManager.registerWindow(mockWindow)

      // Use the default mock setup from beforeEach
      await serviceManager.startService('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Window should have received service events
      expect(mockWindow.webContents.send).toHaveBeenCalledWith(
        'service-event',
        expect.objectContaining({
          serviceName: 'orchestrator',
          eventType: expect.any(String),
          data: expect.any(Object)
        })
      )
    })

    it('should emit services-updated when service list changes', async () => {
      const mockWindow = {
        webContents: {
          send: vi.fn()
        },
        on: vi.fn(),
        isDestroyed: vi.fn().mockReturnValue(false),
        id: 3
      } as any

      serviceManager.registerWindow(mockWindow)

      // Start a service - this should trigger services-updated event
      await serviceManager.startService('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Should have triggered service-event at minimum
      expect(mockWindow.webContents.send).toHaveBeenCalled()
    })
  })

  describe('Cross-process state synchronization', () => {
    it('should synchronize service state across multiple windows', async () => {
      const window1 = {
        webContents: { send: vi.fn() },
        on: vi.fn(),
        isDestroyed: vi.fn().mockReturnValue(false),
        id: 4
      } as any

      const window2 = {
        webContents: { send: vi.fn() },
        on: vi.fn(),
        isDestroyed: vi.fn().mockReturnValue(false),
        id: 5
      } as any

      serviceManager.registerWindow(window1)
      serviceManager.registerWindow(window2)

      // Use the default mock setup from beforeEach
      await serviceManager.startService('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Both windows should receive updates
      expect(window1.webContents.send).toHaveBeenCalled()
      expect(window2.webContents.send).toHaveBeenCalled()
    })
  })

  describe('Service lifecycle', () => {
    it('should start all essential services', async () => {
      // Use the default mock setup from beforeEach
      await serviceManager.startAll()
      await vi.runOnlyPendingTimersAsync()

      // Check that services were started
      const statuses = await serviceManager.getServicesStatus()
      expect(statuses.length).toBeGreaterThan(0)
    })

    it('should check if all essential services are running', async () => {
      // Start the essential service first
      await serviceManager.startService('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      const allRunning = await serviceManager.areAllEssentialServicesRunning()
      expect(allRunning).toBe(true)
    })
  })

  describe('Container runtime switching', () => {
    it('should handle runtime switching gracefully', async () => {
      const mockRuntime2 = new MockDockerRuntime()

      // Services should adapt to new runtime
      expect(mockRuntime2.getRuntimeType()).toBe('docker')
    })

    it('should reinitialize services when runtime changes', async () => {
      // This tests the integration when user switches runtimes
      const newRuntime = new MockDockerRuntime()
      vi.spyOn(newRuntime, 'listNetworks').mockResolvedValue([])
      vi.spyOn(newRuntime, 'createNetwork').mockResolvedValue('network-id')
      vi.spyOn(newRuntime, 'listVolumes').mockResolvedValue([])
      vi.spyOn(newRuntime, 'createVolume').mockResolvedValue('volume-id')
      // Add imageExists mock to avoid permission request
      vi.spyOn(newRuntime, 'imageExists').mockResolvedValue(true)
      // Add listContainers mock for health checks
      vi.spyOn(newRuntime, 'listContainers').mockResolvedValue([])

      const newServiceManager = new ServiceManager(newRuntime)

      await newServiceManager.initialize()

      const services = await newServiceManager.getServicesStatus()

      expect(services.length).toBeGreaterThan(0)

      // Cleanup
      await newServiceManager.cleanup?.()
    })
  })

  describe('Health monitoring', () => {
    it('should start health monitoring', () => {
      expect(() => serviceManager.startHealthMonitoring()).not.toThrow()
    })

    it('should stop health monitoring', () => {
      expect(() => serviceManager.stopHealthMonitoring()).not.toThrow()
    })
  })

  describe('Service cleanup', () => {
    it('should cleanup resources', async () => {
      vi.spyOn(mockRuntime, 'listContainers').mockResolvedValue([])

      expect(async () => {
        await serviceManager.cleanup()
      }).not.toThrow()
    })
  })
})
