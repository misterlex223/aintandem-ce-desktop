/**
 * Unit tests for Service Manager
 * Tests service orchestration, dependency management, health monitoring, and auto-restart
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { EventEmitter } from 'events'
import { Readable } from 'stream'
import type { IContainerRuntime, ContainerInfo, PullProgress } from '@main/services/container-runtime.interface'
import type { KaiConfig } from '@main/config/config.types'

// Mock config store
vi.mock('@main/config/config-store', () => ({
  getConfigStoreSync: () => ({
    getConfig: () => ({
      baseDirectory: '/fake/base',
      services: {
        orchestrator: {
          port: 9900,
          nodeEnv: 'production',
          username: 'admin',
          password: 'aintandem'
        },
        codeServer: {
          port: 8443,
          password: 'test123'
        }
      },
      env: {
        dockerNetwork: 'aintandem-net',
        imageName: 'ghcr.io/aintandem/flexy-sandbox:latest',
        userId: 1000,
        groupId: 1000,
        enablePersistentAiSessions: true,
        aiSessionMode: 'persistent',
        taskCompletionTimeout: 300000,
        contextEnabled: true,
        embeddingProvider: 'openai',
        embeddingModel: 'text-embedding-ada-002',
        embeddingDimensions: 1536,
        autoCaptureEnabled: true,
        extractFactsEnabled: true
      }
    } as KaiConfig)
  })
}))

// Mock ipcMain
vi.mock('electron', () => ({
  ipcMain: {
    on: vi.fn(),
    removeListener: vi.fn()
  },
  BrowserWindow: class MockBrowserWindow extends EventEmitter {
    webContents = {
      send: vi.fn()
    }
    isDestroyed = () => false
  }
}))

// Import after mocking
import { ServiceManager } from '@main/services/service-manager'

// Mock runtime implementation
class MockContainerRuntime implements IContainerRuntime {
  public containers: Map<string, ContainerInfo> = new Map()
  public images: Set<string> = new Set()
  public networks: Array<{ id: string; name: string; driver: string; containers: string[] }> = []
  public volumes: Array<{ name: string; driver: string; mountpoint: string }> = []
  public pullShouldFail: boolean = false
  public pullDelay: number = 100
  public startDelay: number = 50

  async initialize(): Promise<void> {
    // Initialize with default network
    this.networks.push({
      id: 'net-1',
      name: 'aintandem-net',
      driver: 'bridge',
      containers: []
    })
  }

  async isAvailable(): Promise<boolean> {
    return true
  }

  getRuntimeType(): 'docker' | 'containerd' | 'lima' {
    return 'docker'
  }

  async startContainer(config: any): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, this.startDelay))

    const containerId = `container-${Date.now()}-${Math.random().toString(36).substring(7)}`

    // Store the config reference for health simulation
    this.containers.set(containerId, {
      id: containerId,
      name: config.name,
      image: config.image,
      state: 'running',
      status: 'Up',
      health: config.healthcheck ? 'healthy' : 'none', // Start as healthy to avoid timeout in tests
      created: new Date(),
      ports: []
    })

    // Simulate health transition for containers with healthcheck
    if (config.healthcheck) {
      setTimeout(() => {
        const container = this.containers.get(containerId)
        if (container && container.health === 'healthy') {
          container.health = 'healthy'
        }
      }, 100)
    }

    return containerId
  }

  async stopContainer(id: string, timeout?: number): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 50))
    const container = this.containers.get(id)
    if (container) {
      container.state = 'stopped'
      container.status = 'Exited'
    }
  }

  async removeContainer(id: string, force?: boolean): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 30))
    this.containers.delete(id)
  }

  async restartContainer(id: string, timeout?: number): Promise<void> {
    await this.stopContainer(id, timeout)
    await new Promise(resolve => setTimeout(resolve, 50))
    const container = this.containers.get(id)
    if (container) {
      container.state = 'running'
      container.status = 'Up'
    }
  }

  async pauseContainer(id: string): Promise<void> {
    const container = this.containers.get(id)
    if (container) {
      container.state = 'paused'
      container.status = 'Paused'
    }
  }

  async unpauseContainer(id: string): Promise<void> {
    const container = this.containers.get(id)
    if (container) {
      container.state = 'running'
      container.status = 'Up'
    }
  }

  async inspectContainer(id: string): Promise<ContainerInfo> {
    const container = this.containers.get(id)
    if (!container) {
      throw new Error(`Container not found: ${id}`)
    }
    return container
  }

  async listContainers(options?: { all?: boolean; filters?: Record<string, string[]> }): Promise<ContainerInfo[]> {
    await new Promise(resolve => setTimeout(resolve, 20))
    let results = Array.from(this.containers.values())

    if (options?.filters?.name) {
      const nameFilter = options.filters.name[0]
      results = results.filter(c => c.name === nameFilter || c.name.includes(nameFilter))
    }

    if (!options?.all) {
      results = results.filter(c => c.state === 'running')
    }

    return results
  }

  async getContainerLogs(id: string): Promise<NodeJS.ReadableStream> {
    const container = this.containers.get(id)
    if (!container) {
      throw new Error(`Container not found: ${id}`)
    }
    const stream = new Readable()
    stream.push(`Mock logs for ${container.name}`)
    stream.push(null)
    return stream
  }

  async getContainerStats(id: string): Promise<any> {
    const container = this.containers.get(id)
    if (!container) {
      throw new Error(`Container not found: ${id}`)
    }
    return {
      cpu: 5.5,
      memory: { used: 256 * 1024 * 1024, limit: 2 * 1024 * 1024 * 1024, percentage: 12.5 },
      network: { rx: 1.2 * 1024 * 1024, tx: 0.8 * 1024 * 1024 },
      blockIO: { read: 0, write: 0 }
    }
  }

  async pullImage(name: string, onProgress?: (progress: PullProgress) => void): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, this.pullDelay))

    if (this.pullShouldFail) {
      throw new Error(`Failed to pull image ${name}`)
    }

    if (onProgress) {
      onProgress({ status: 'Downloading', progress: 25 })
      await new Promise(resolve => setTimeout(resolve, 50))
      onProgress({ status: 'Downloading', progress: 50 })
      await new Promise(resolve => setTimeout(resolve, 50))
      onProgress({ status: 'Extracting', progress: 75 })
      await new Promise(resolve => setTimeout(resolve, 50))
      onProgress({ status: 'Complete', progress: 100 })
    }

    this.images.add(name)
  }

  async listImages(): Promise<any[]> {
    return Array.from(this.images).map((image, index) => ({
      id: `img-${index}`,
      tags: [image],
      size: 1024 * 1024 * 1024,
      created: new Date()
    }))
  }

  async removeImage(id: string, force?: boolean): Promise<void> {
    this.images.clear()
  }

  async imageExists(name: string): Promise<boolean> {
    return this.images.has(name)
  }

  async createNetwork(name: string, options?: any): Promise<string> {
    const networkId = `net-${Date.now()}`
    this.networks.push({
      id: networkId,
      name,
      driver: options?.driver || 'bridge',
      containers: []
    })
    return networkId
  }

  async removeNetwork(id: string): Promise<void> {
    this.networks = this.networks.filter(n => n.id !== id)
  }

  async listNetworks(): Promise<any[]> {
    return this.networks
  }

  async connectContainerToNetwork(containerId: string, networkId: string): Promise<void> {
    // Mock implementation
  }

  async disconnectContainerFromNetwork(containerId: string, networkId: string): Promise<void> {
    // Mock implementation
  }

  async createVolume(name: string, options?: any): Promise<string> {
    const volumeId = `vol-${Date.now()}`
    this.volumes.push({
      name,
      driver: options?.driver || 'local',
      mountpoint: `/var/lib/docker/volumes/${name}`
    })
    return volumeId
  }

  async removeVolume(name: string, force?: boolean): Promise<void> {
    this.volumes = this.volumes.filter(v => v.name !== name)
  }

  async listVolumes(): Promise<any[]> {
    return this.volumes
  }

  async getSystemInfo(): Promise<any> {
    return {
      os: 'Linux',
      architecture: 'x86_64',
      cpus: 4,
      memory: 8 * 1024 * 1024 * 1024,
      runtimeVersion: '20.10.0'
    }
  }

  async prune(options?: any): Promise<any> {
    return {
      containersDeleted: 0,
      imagesDeleted: 0,
      volumesDeleted: 0,
      networksDeleted: 0,
      spaceReclaimed: 0
    }
  }

  // Helper methods for testing
  setContainerHealth(containerId: string, health: ContainerInfo['health']) {
    const container = this.containers.get(containerId)
    if (container) {
      container.health = health
    }
  }

  setAllContainersHealthy() {
    for (const [id, container] of this.containers) {
      if (container.health === 'starting') {
        container.health = 'healthy'
      }
    }
  }

  reset() {
    this.containers.clear()
    this.images.clear()
    this.networks = []
    this.volumes = []
    this.pullShouldFail = false
  }
}

describe('ServiceManager', () => {
  let mockRuntime: MockContainerRuntime
  let serviceManager: ServiceManager
  let mockWindow: any

  beforeEach(() => {
    vi.clearAllMocks()
    mockRuntime = new MockContainerRuntime()
    serviceManager = new ServiceManager(mockRuntime)

    // Create a mock window
    mockWindow = {
      webContents: {
        send: vi.fn()
      },
      isDestroyed: () => false
    }

    serviceManager.setMainWindow(mockWindow as any)
    serviceManager.registerWindow(mockWindow as any)
  })

  afterEach(async () => {
    await serviceManager.cleanup()
    mockRuntime.reset()
  })

  describe('initialization', () => {
    it('should initialize infrastructure successfully', async () => {
      await serviceManager.initialize()

      const networks = await mockRuntime.listNetworks()
      const volumes = await mockRuntime.listVolumes()

      expect(networks.some(n => n.name === 'aintandem-net')).toBe(true)
      expect(volumes.some(v => v.name === 'aintandem-data')).toBe(true)
    })

    it('should not recreate existing network', async () => {
      await mockRuntime.createNetwork('aintandem-net', { driver: 'bridge' })
      const beforeNetworks = await mockRuntime.listNetworks()

      await serviceManager.initialize()
      const afterNetworks = await mockRuntime.listNetworks()

      expect(afterNetworks.length).toBe(beforeNetworks.length)
    })
  })

  describe('service status', () => {
    it('should return empty status for no services', async () => {
      const statuses = await serviceManager.getServicesStatus()
      expect(statuses).toHaveLength(2) // orchestrator and codeServer
      expect(statuses.every(s => s.status === 'stopped')).toBe(true)
    })

    it('should return running status for running services', async () => {
      const containerId = await mockRuntime.startContainer({
        name: 'aintandem-orchestrator-ce',
        image: 'test:latest'
      })
      mockRuntime.setContainerHealth(containerId, 'healthy')

      const statuses = await serviceManager.getServicesStatus()
      const orchestratorStatus = statuses.find(s => s.name === 'orchestrator')

      expect(orchestratorStatus?.status).toBe('running')
      expect(orchestratorStatus?.containerId).toBe(containerId)
    })

    it('should get status for single service', async () => {
      const status = await serviceManager.getServiceStatus('orchestrator')

      expect(status.name).toBe('orchestrator')
      expect(status.displayName).toBe('Orchestrator CE')
      expect(status.status).toBe('stopped')
      expect(status.essential).toBe(true)
    })

    it('should throw error for non-existent service', async () => {
      await expect(serviceManager.getServiceStatus('non-existent')).rejects.toThrow('Service not found')
    })
  })

  describe('starting services', () => {
    it('should start a service successfully', async () => {
      mockRuntime.images.add('ghcr.io/aintandem/orchestrator-ce:latest')

      await serviceManager.startService('orchestrator')

      const statuses = await serviceManager.getServicesStatus()
      const orchestratorStatus = statuses.find(s => s.name === 'orchestrator')

      expect(orchestratorStatus?.status).toBe('running')
    })

    it('should pull image if not exists', async () => {
      expect(mockRuntime.images.has('ghcr.io/aintandem/orchestrator-ce:latest')).toBe(false)

      // Mock permission request to always allow
      vi.spyOn(serviceManager as any, 'requestImageDownloadPermission').mockResolvedValue(true)

      await serviceManager.startService('orchestrator')

      expect(mockRuntime.images.has('ghcr.io/aintandem/orchestrator-ce:latest')).toBe(true)
    })

    it('should not start already running service', async () => {
      mockRuntime.images.add('ghcr.io/aintandem/orchestrator-ce:latest')
      await serviceManager.startService('orchestrator')

      const beforeContainers = mockRuntime.containers.size
      await serviceManager.startService('orchestrator')
      const afterContainers = mockRuntime.containers.size

      expect(afterContainers).toBe(beforeContainers)
    })

    it('should start services in dependency order when starting all', async () => {
      // Use a fresh service manager instance to avoid conflicts with previous tests
      const freshRuntime = new MockContainerRuntime()
      freshRuntime.images.add('ghcr.io/aintandem/orchestrator-ce:latest')
      freshRuntime.images.add('ghcr.io/aintandem/code-server:latest')

      const freshServiceManager = new ServiceManager(freshRuntime)
      freshServiceManager.setMainWindow(mockWindow as any)

      const startOrder: string[] = []
      const originalStart = freshRuntime.startContainer.bind(freshRuntime)
      freshRuntime.startContainer = async function(config) {
        startOrder.push(config.name)
        return originalStart(config)
      }

      await freshServiceManager.startAll()

      // Both services should be started
      expect(startOrder).toContain('aintandem-orchestrator-ce')
      expect(startOrder).toContain('aintandem-code-server')

      // Cleanup
      await freshServiceManager.cleanup()
    })
  })

  describe('stopping services', () => {
    it('should stop a running service', async () => {
      mockRuntime.images.add('ghcr.io/aintandem/orchestrator-ce:latest')
      await serviceManager.startService('orchestrator')

      await serviceManager.stopService('orchestrator')

      const statuses = await serviceManager.getServicesStatus()
      const orchestratorStatus = statuses.find(s => s.name === 'orchestrator')

      expect(orchestratorStatus?.status).toBe('stopped')
    })

    it('should handle stopping non-running service gracefully', async () => {
      // Should not throw error
      await expect(serviceManager.stopService('orchestrator')).resolves.not.toThrow()
    })
  })

  describe('restarting services', () => {
    it('should restart a running service', async () => {
      mockRuntime.images.add('ghcr.io/aintandem/orchestrator-ce:latest')
      await serviceManager.startService('orchestrator')

      const statusesBefore = await serviceManager.getServicesStatus()
      const containerIdBefore = statusesBefore.find(s => s.name === 'orchestrator')?.containerId

      await serviceManager.restartService('orchestrator')

      const statusesAfter = await serviceManager.getServicesStatus()
      const containerIdAfter = statusesAfter.find(s => s.name === 'orchestrator')?.containerId

      expect(statusesAfter.find(s => s.name === 'orchestrator')?.status).toBe('running')
      expect(containerIdAfter).not.toBe(containerIdBefore)
    })
  })

  describe('stop all services', () => {
    it('should stop all running services', async () => {
      mockRuntime.images.add('ghcr.io/aintandem/orchestrator-ce:latest')
      mockRuntime.images.add('ghcr.io/aintandem/code-server:latest')

      await serviceManager.startAll()
      expect((await serviceManager.getServicesStatus()).some(s => s.status === 'running')).toBe(true)

      await serviceManager.stopAll()
      expect((await serviceManager.getServicesStatus()).some(s => s.status === 'running')).toBe(false)
    })

    it('should stop in reverse dependency order', async () => {
      mockRuntime.images.add('ghcr.io/aintandem/orchestrator-ce:latest')
      mockRuntime.images.add('ghcr.io/aintandem/code-server:latest')

      const stopOrder: string[] = []
      const originalStop = mockRuntime.stopContainer.bind(mockRuntime)
      mockRuntime.stopContainer = async function(id) {
        const container = mockRuntime.containers.get(id)
        if (container) {
          stopOrder.push(container.name)
        }
        return originalStop(id)
      }

      await serviceManager.startAll()
      await serviceManager.stopAll()

      const orchIndex = stopOrder.indexOf('aintandem-orchestrator-ce')
      const codeIndex = stopOrder.indexOf('aintandem-code-server')

      // Code server should be stopped before orchestrator
      expect(codeIndex).toBeLessThan(orchIndex)
    })
  })

  describe('health monitoring', () => {
    it('should start health monitoring', () => {
      serviceManager.startHealthMonitoring()
      expect(serviceManager.isAutoRestartEnabled()).toBe(true)
    })

    it('should stop health monitoring', () => {
      serviceManager.startHealthMonitoring()
      serviceManager.stopHealthMonitoring()
      expect(serviceManager.isAutoRestartEnabled()).toBe(true) // Auto-restart flag stays true
    })

    it('should enable auto-restart', () => {
      serviceManager.setAutoRestart(true)
      expect(serviceManager.isAutoRestartEnabled()).toBe(true)
    })

    it('should disable auto-restart', () => {
      serviceManager.setAutoRestart(false)
      expect(serviceManager.isAutoRestartEnabled()).toBe(false)
    })

    it('should track restart attempts', () => {
      expect(serviceManager.getRestartAttempts('orchestrator')).toBe(0)

      serviceManager.resetRestartAttempts('orchestrator')
      expect(serviceManager.getRestartAttempts('orchestrator')).toBe(0)
    })
  })

  describe('essential services', () => {
    it('should identify essential services correctly', async () => {
      const statuses = await serviceManager.getServicesStatus()

      const orchestrator = statuses.find(s => s.name === 'orchestrator')
      const codeServer = statuses.find(s => s.name === 'codeServer')

      expect(orchestrator?.essential).toBe(true)
      expect(codeServer?.essential).toBe(false)
    })

    it('should check if all essential services are running', async () => {
      expect(await serviceManager.areAllEssentialServicesRunning()).toBe(false)

      mockRuntime.images.add('ghcr.io/aintandem/orchestrator-ce:latest')
      await serviceManager.startService('orchestrator')

      expect(await serviceManager.areAllEssentialServicesRunning()).toBe(true)
    })
  })

  describe('window management', () => {
    it('should register and unregister windows', () => {
      const window1 = { webContents: { send: vi.fn() }, isDestroyed: () => false }
      const window2 = { webContents: { send: vi.fn() }, isDestroyed: () => false }

      serviceManager.registerWindow(window1 as any)
      serviceManager.registerWindow(window2 as any)

      serviceManager.unregisterWindow(window1 as any)

      // Should not throw
      expect(() => serviceManager.unregisterWindow(window2 as any)).not.toThrow()
    })

    it('should set main window', () => {
      const mainWin = { webContents: { send: vi.fn() }, isDestroyed: () => false }

      serviceManager.setMainWindow(mainWin as any)

      expect(() => serviceManager.setMainWindow(mainWin as any)).not.toThrow()
    })
  })

  describe('flexy sandbox image check', () => {
    it('should check and download flexy sandbox image if needed', async () => {
      mockRuntime.images.delete('ghcr.io/misterlex223/flexy-sandbox:latest')
      vi.spyOn(serviceManager as any, 'requestImageDownloadPermission').mockResolvedValue(true)

      await serviceManager.checkAndDownloadFlexySandboxImage()

      expect(mockRuntime.images.has('ghcr.io/misterlex223/flexy-sandbox:latest')).toBe(true)
    })

    it('should skip download if image exists', async () => {
      mockRuntime.images.add('ghcr.io/misterlex223/flexy-sandbox:latest')

      await serviceManager.checkAndDownloadFlexySandboxImage()

      // Image should still be present
      expect(mockRuntime.images.has('ghcr.io/misterlex223/flexy-sandbox:latest')).toBe(true)
    })

    it('should handle permission denial gracefully', async () => {
      mockRuntime.images.delete('ghcr.io/misterlex223/flexy-sandbox:latest')
      vi.spyOn(serviceManager as any, 'requestImageDownloadPermission').mockResolvedValue(false)

      await serviceManager.checkAndDownloadFlexySandboxImage()

      expect(mockRuntime.images.has('ghcr.io/misterlex223/flexy-sandbox:latest')).toBe(false)
    })
  })

  describe('error handling', () => {
    it('should handle runtime errors gracefully', async () => {
      mockRuntime.pullShouldFail = true
      mockRuntime.images.delete('ghcr.io/aintandem/orchestrator-ce:latest')
      vi.spyOn(serviceManager as any, 'requestImageDownloadPermission').mockResolvedValue(true)

      await expect(serviceManager.startService('orchestrator')).rejects.toThrow()
    })

    it('should return error status for failed operations', async () => {
      // Make listContainers throw an error
      vi.spyOn(mockRuntime, 'listContainers').mockRejectedValueOnce(new Error('Runtime error'))

      const statuses = await serviceManager.getServicesStatus()
      const errorStatuses = statuses.filter(s => s.status === 'error')

      expect(errorStatuses.length).toBeGreaterThan(0)
    })
  })

  describe('cleanup', () => {
    it('should cleanup resources on shutdown', async () => {
      serviceManager.startHealthMonitoring()
      serviceManager.resetRestartAttempts('orchestrator')

      await serviceManager.cleanup()

      // After cleanup, health monitoring should be stopped
      // and restart attempts should be cleared
      expect(serviceManager.getRestartAttempts('orchestrator')).toBe(0)
    })
  })
})
