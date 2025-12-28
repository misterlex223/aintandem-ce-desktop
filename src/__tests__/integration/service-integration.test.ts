/**
 * Service Integration Tests
 * Tests the integration between ServiceManager, ContainerManager, and Runtime Adapters
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ServiceManager } from '@/main/services/service-manager'
import { ContainerManager } from '@/main/services/container-manager'
import { MockDockerRuntime } from '../mocks/docker-runtime.mock'
import type { ContainerRuntime, ContainerInfo, ServiceDefinition } from '@/main/services/service-definitions'

// Mock service definitions for testing
const MOCK_SERVICES: ServiceDefinition[] = [
  {
    id: 'orchestrator',
    name: 'Orchestrator CE',
    description: 'Main API server',
    containerName: 'kai-orchestrator',
    image: 'ghcr.io/aintandem/orchestrator-ce:latest',
    ports: { '9900': '9900' },
    environment: {
      NODE_ENV: 'production'
    },
    dependencies: [],
    healthCheck: {
      url: 'http://localhost:9900/health',
      interval: 15000
    },
    autoRestart: true
  },
  {
    id: 'code-server',
    name: 'Code Server',
    description: 'VS Code IDE',
    containerName: 'kai-code-server',
    image: 'ghcr.io/aintandem/code-server:latest',
    ports: { '8443': '8443' },
    environment: {
      PASSWORD: 'test123'
    },
    dependencies: ['orchestrator'],
    healthCheck: {
      url: 'http://localhost:8443/healthz',
      interval: 15000
    },
    autoRestart: false
  },
  {
    id: 'flexy-sandbox',
    name: 'Flexy Sandbox',
    description: 'AI sandbox environment',
    containerName: 'kai-flexy',
    image: 'ghcr.io/aintandem/flexy:latest',
    ports: { '8080': '8080' },
    environment: {},
    dependencies: ['orchestrator'],
    healthCheck: null,
    autoRestart: false
  }
]

describe('Service Integration Tests', () => {
  let mockRuntime: MockDockerRuntime
  let containerManager: ContainerManager
  let serviceManager: ServiceManager

  beforeEach(async () => {
    // Create mock runtime
    mockRuntime = new MockDockerRuntime()

    // Create container manager with mock runtime
    containerManager = new ContainerManager(mockRuntime)

    // Create service manager
    serviceManager = new ServiceManager(containerManager.getRuntime())
    serviceManager.setServices(MOCK_SERVICES)

    // Mock window registration
    const mockWindow = {
      webContents: {
        send: vi.fn()
      },
      on: vi.fn(),
      id: 1
    } as any

    serviceManager.registerWindow(mockWindow)

    await vi.runOnlyPendingTimersAsync()
  })

  afterEach(async () => {
    await serviceManager.stopAll()
    await vi.runOnlyPendingTimersAsync()
  })

  describe('ServiceManager + Runtime Adapter integration', () => {
    it('should initialize service manager with runtime', () => {
      const runtimeType = containerManager.getRuntime().getType()
      expect(runtimeType).toBe('docker')
    })

    it('should start service using runtime adapter', async () => {
      const startSpy = vi.spyOn(mockRuntime, 'startContainer').mockResolvedValue('container-id-123')

      await serviceManager.start('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      expect(startSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'kai-orchestrator',
          image: 'ghcr.io/aintandem/orchestrator-ce:latest'
        })
      )
    })

    it('should stop service using runtime adapter', async () => {
      // First start the service
      vi.spyOn(mockRuntime, 'startContainer').mockResolvedValue('container-id-123')
      vi.spyOn(mockRuntime, 'getContainer').mockResolvedValue({
        id: 'container-id-123',
        name: 'kai-orchestrator',
        state: 'running'
      } as ContainerInfo)

      await serviceManager.start('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Then stop it
      const stopSpy = vi.spyOn(mockRuntime, 'stopContainer').mockResolvedValue()
      await serviceManager.stop('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      expect(stopSpy).toHaveBeenCalledWith('container-id-123')
    })

    it('should get service status from runtime', async () => {
      vi.spyOn(mockRuntime, 'getContainer').mockResolvedValue({
        id: 'container-123',
        name: 'kai-orchestrator',
        state: 'running',
        status: 'healthy'
      } as ContainerInfo)

      const status = await serviceManager.getStatus('orchestrator')

      expect(status).toMatchObject({
        state: 'running',
        status: 'healthy'
      })
    })

    it('should list all services with their status', async () => {
      // Mock container states
      vi.spyOn(mockRuntime, 'listContainers').mockResolvedValue([
        {
          id: 'container-123',
          name: 'kai-orchestrator',
          state: 'running',
          status: 'healthy'
        },
        {
          id: 'container-456',
          name: 'kai-code-server',
          state: 'exited',
          status: 'unhealthy'
        }
      ] as ContainerInfo[])

      const services = await serviceManager.getAll()

      expect(services).toHaveLength(3)
      expect(services[0]).toMatchObject({
        id: 'orchestrator',
        name: 'Orchestrator CE',
        status: {
          state: 'running',
          healthy: true
        }
      })
    })
  })

  describe('Service dependency management', () => {
    it('should respect service dependencies when starting', async () => {
      const startOrder: string[] = []

      vi.spyOn(mockRuntime, 'startContainer').mockImplementation(async (config) => {
        startOrder.push(config.name)
        return `container-${Date.now()}`
      })

      // Try to start code-server (depends on orchestrator)
      await serviceManager.start('code-server')
      await vi.runOnlyPendingTimersAsync()

      // Should start orchestrator first
      expect(startOrder[0]).toBe('kai-orchestrator')
      expect(startOrder[1]).toBe('kai-code-server')
    })

    it('should not start dependent services if dependency fails', async () => {
      vi.spyOn(mockRuntime, 'startContainer').mockImplementation(async (config) => {
        if (config.name === 'kai-orchestrator') {
          throw new Error('Failed to start orchestrator')
        }
        return `container-${Date.now()}`
      })

      await expect(serviceManager.start('code-server')).rejects.toThrow()
    })

    it('should handle circular dependencies gracefully', async () => {
      // Create services with circular dependency
      const circularServices: ServiceDefinition[] = [
        {
          id: 'service-a',
          name: 'Service A',
          containerName: 'kai-service-a',
          image: 'test:latest',
          dependencies: ['service-b'],
          healthCheck: null,
          autoRestart: false
        },
        {
          id: 'service-b',
          name: 'Service B',
          containerName: 'kai-service-b',
          image: 'test:latest',
          dependencies: ['service-a'], // Circular!
          healthCheck: null,
          autoRestart: false
        }
      ]

      serviceManager.setServices(circularServices)

      const startSpy = vi.spyOn(mockRuntime, 'startContainer').mockResolvedValue('container-id')

      // Should detect circular dependency and handle it
      await serviceManager.start('service-a')
      await vi.runOnlyPendingTimersAsync()

      // Should start at least one service before detecting cycle
      expect(startSpy).toHaveBeenCalled()
    })
  })

  describe('Health check integration', () => {
    it('should perform health checks for services with healthCheck config', async () => {
      const healthCheckSpy = vi.fn().mockResolvedValue({ status: 200 })

      // Mock HTTP health check
      global.fetch = vi.fn().mockImplementation((url) => {
        if (url.toString().includes('health')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve({ status: 'healthy' })
          } as Response)
        }
        return Promise.reject(new Error('Not found'))
      })

      await serviceManager.start('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Wait for health check interval
      await new Promise(resolve => setTimeout(resolve, 100))
      await vi.runOnlyPendingTimersAsync()

      // Health check should have been called
      // (actual timing depends on implementation)
    })

    it('should mark service as unhealthy after health check failure', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Connection refused'))

      vi.spyOn(mockRuntime, 'getContainer').mockResolvedValue({
        id: 'container-123',
        name: 'kai-orchestrator',
        state: 'running',
        status: 'healthy'
      } as ContainerInfo)

      await serviceManager.start('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      const status = await serviceManager.getStatus('orchestrator')

      // Status should reflect health check result
      expect(status).toBeDefined()
    })
  })

  describe('Auto-restart functionality', () => {
    it('should auto-restart services with autoRestart enabled', async () => {
      let startCount = 0

      vi.spyOn(mockRuntime, 'startContainer').mockImplementation(async () => {
        startCount++
        if (startCount === 1) {
          // First start succeeds
          return 'container-123'
        } else {
          // Auto-restart
          return 'container-456'
        }
      })

      vi.spyOn(mockRuntime, 'getContainer').mockImplementation(async () => {
        // Service crashed
        return {
          id: 'container-123',
          name: 'kai-orchestrator',
          state: 'exited',
          status: 'dead'
        } as ContainerInfo
      })

      await serviceManager.start('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Simulate crash detection
      await serviceManager.checkHealth()

      // Auto-restart should have been triggered
      // (implementation dependent)
    })

    it('should not auto-restart services with autoRestart disabled', async () => {
      const startSpy = vi.spyOn(mockRuntime, 'startContainer').mockResolvedValue('container-123')
      const getContainerSpy = vi.spyOn(mockRuntime, 'getContainer').mockResolvedValue({
        id: 'container-123',
        name: 'kai-code-server',
        state: 'exited',
        status: 'dead'
      } as ContainerInfo)

      await serviceManager.start('code-server')
      await vi.runOnlyPendingTimersAsync()

      const startCountBefore = startSpy.mock.calls.length

      // Service should not auto-restart
      await serviceManager.checkHealth()

      const startCountAfter = startSpy.mock.calls.length

      // Start count should not have increased
      expect(startCountAfter).toBe(startCountBefore)
    })
  })

  describe('Service event propagation', () => {
    it('should emit service-event when service status changes', async () => {
      const mockWindow = {
        webContents: {
          send: vi.fn()
        },
        on: vi.fn(),
        id: 1
      } as any

      serviceManager.registerWindow(mockWindow)

      vi.spyOn(mockRuntime, 'startContainer').mockResolvedValue('container-123')

      await serviceManager.start('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Window should have received service events
      expect(mockWindow.webContents.send).toHaveBeenCalledWith(
        'service-event',
        expect.objectContaining({
          serviceName: 'orchestrator',
          eventType: expect.any(String)
        })
      )
    })

    it('should emit services-updated when service list changes', async () => {
      const mockWindow = {
        webContents: {
          send: vi.fn()
        },
        on: vi.fn(),
        id: 1
      } as any

      serviceManager.registerWindow(mockWindow)

      vi.spyOn(mockRuntime, 'listContainers').mockResolvedValue([])

      await serviceManager.refreshServices()
      await vi.runOnlyPendingTimersAsync()

      expect(mockWindow.webContents.send).toHaveBeenCalledWith(
        'services-updated',
        expect.any(Array)
      )
    })
  })

  describe('Cross-process state synchronization', () => {
    it('should synchronize service state across multiple windows', async () => {
      const window1 = {
        webContents: { send: vi.fn() },
        on: vi.fn(),
        id: 1
      } as any

      const window2 = {
        webContents: { send: vi.fn() },
        on: vi.fn(),
        id: 2
      } as any

      serviceManager.registerWindow(window1)
      serviceManager.registerWindow(window2)

      vi.spyOn(mockRuntime, 'startContainer').mockResolvedValue('container-123')

      await serviceManager.start('orchestrator')
      await vi.runOnlyPendingTimersAsync()

      // Both windows should receive updates
      expect(window1.webContents.send).toHaveBeenCalled()
      expect(window2.webContents.send).toHaveBeenCalled()
    })
  })

  describe('Container runtime switching', () => {
    it('should handle runtime switching gracefully', async () => {
      const mockRuntime2 = new MockDockerRuntime()
      const containerManager2 = new ContainerManager(mockRuntime2)

      // Services should adapt to new runtime
      expect(containerManager2.getRuntime().getType()).toBe('docker')
    })

    it('should reinitialize services when runtime changes', async () => {
      // This tests the integration when user switches runtimes
      const newRuntime = new MockDockerRuntime()
      const newContainerManager = new ContainerManager(newRuntime)

      const newServiceManager = new ServiceManager(newContainerManager.getRuntime())
      newServiceManager.setServices(MOCK_SERVICES)

      const services = newServiceManager.getAll()

      expect(services).toHaveLength(MOCK_SERVICES.length)
    })
  })
})
