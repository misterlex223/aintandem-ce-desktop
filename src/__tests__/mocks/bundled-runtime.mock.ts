/**
 * Mock Bundled Runtime for Testing
 * Implements IContainerRuntime interface for bundled containerd runtime
 */

import { Readable } from 'stream'
import type {
  IContainerRuntime,
  ContainerConfig,
  ContainerInfo,
  ImageInfo,
  NetworkInfo,
  VolumeInfo,
  PullProgress
} from '@main/services/container-runtime.interface'

export class MockBundledRuntime implements IContainerRuntime {
  public containers: Map<string, ContainerInfo> = new Map()
  public images: Set<string> = new Set()
  public networks: Array<{ id: string; name: string; driver: string; containers: string[] }> = []
  public volumes: Array<{ name: string; driver: string; mountpoint: string }> = []
  public pullShouldFail: boolean = false
  public pullDelay: number = 100
  public startDelay: number = 50
  public available: boolean = true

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
    return this.available
  }

  getRuntimeType(): 'docker' | 'containerd' | 'lima' {
    // Bundled runtime uses containerd on Linux/Windows, Lima on macOS
    return process.platform === 'darwin' ? 'lima' : 'containerd'
  }

  async startContainer(config: ContainerConfig): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, this.startDelay))

    const containerId = `bundled-${Date.now()}-${Math.random().toString(36).substring(7)}`

    this.containers.set(containerId, {
      id: containerId,
      name: config.name,
      image: config.image,
      state: 'running',
      status: 'Up',
      health: config.healthcheck ? 'healthy' : 'none',
      created: new Date(),
      ports: []
    })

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

  async listContainers(options?: {
    all?: boolean
    filters?: Record<string, string[]>
  }): Promise<ContainerInfo[]> {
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
    stream.push(`Mock bundled runtime logs for ${container.name}`)
    stream.push(null)
    return stream
  }

  async getContainerStats(id: string): Promise<{
    cpu: number
    memory: { used: number; limit: number; percentage: number }
    network: { rx: number; tx: number }
    blockIO: { read: number; write: number }
  }> {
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

  async pullImage(
    name: string,
    onProgress?: (progress: PullProgress) => void
  ): Promise<void> {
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

  async listImages(): Promise<ImageInfo[]> {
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

  async createNetwork(
    name: string,
    options?: { driver?: string; internal?: boolean; attachable?: boolean }
  ): Promise<string> {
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

  async listNetworks(): Promise<NetworkInfo[]> {
    return this.networks
  }

  async connectContainerToNetwork(containerId: string, networkId: string): Promise<void> {
    const network = this.networks.find(n => n.id === networkId)
    if (network && !network.containers.includes(containerId)) {
      network.containers.push(containerId)
    }
  }

  async disconnectContainerFromNetwork(containerId: string, networkId: string): Promise<void> {
    const network = this.networks.find(n => n.id === networkId)
    if (network) {
      network.containers = network.containers.filter(id => id !== containerId)
    }
  }

  async createVolume(
    name: string,
    options?: { driver?: string; labels?: Record<string, string> }
  ): Promise<string> {
    const volumeId = `vol-${Date.now()}`
    this.volumes.push({
      name,
      driver: options?.driver || 'local',
      mountpoint: `/var/lib/bundled-runtime/volumes/${name}`
    })
    return volumeId
  }

  async removeVolume(name: string, force?: boolean): Promise<void> {
    this.volumes = this.volumes.filter(v => v.name !== name)
  }

  async listVolumes(): Promise<VolumeInfo[]> {
    return this.volumes
  }

  async getSystemInfo(): Promise<{
    os: string
    architecture: string
    cpus: number
    memory: number
    runtimeVersion: string
  }> {
    return {
      os: process.platform,
      architecture: process.arch,
      cpus: 4,
      memory: 8 * 1024 * 1024 * 1024,
      runtimeVersion: '1.0.0'
    }
  }

  async prune(options?: {
    containers?: boolean
    images?: boolean
    volumes?: boolean
    networks?: boolean
  }): Promise<{
    containersDeleted: number
    imagesDeleted: number
    volumesDeleted: number
    networksDeleted: number
    spaceReclaimed: number
  }> {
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
