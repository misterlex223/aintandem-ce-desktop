/**
 * Strict runtime interface types
 *
 * This module defines the strict interface that all container runtime
 * adapters must implement. This ensures consistency across Docker,
 * containerd, and Lima adapters.
 */

/**
 * Container configuration interface
 */
export interface StrictContainerConfig {
  /** Container name */
  name: string
  /** Container image */
  image: string
  /** Command to run (overrides image CMD) */
  command?: string | string[]
  /** Arguments to entrypoint */
  args?: string[]
  /** Environment variables */
  env?: Record<string, string>
  /** Working directory */
  workingDir?: string
  /** Port mappings (host:container) */
  ports?: Record<string, string>
  /** Volume mappings (host:container) */
  volumes?: VolumeMapping[]
  /** Network names */
  networks?: string[]
  /** Restart policy */
  restart?: 'no' | 'always' | 'on-failure' | 'unless-stopped'
  /** Remove container on exit */
  autoRemove?: boolean
  /** Run in detached mode */
  detached?: boolean
  /** Health check configuration */
  healthcheck?: HealthCheckConfig
  /** Labels */
  labels?: Record<string, string>
  /** User to run as */
  user?: string | number
  /** Hostname */
  hostname?: string
}

/**
 * Volume mapping interface
 */
export interface VolumeMapping {
  /** Source path (host) or volume name */
  source: string
  /** Target path (container) */
  target: string
  /** Read-only */
  readonly?: boolean
  /** Volume mode */
  mode?: string
}

/**
 * Health check configuration
 */
export interface HealthCheckConfig {
  /** Command to run */
  test: string[] | string
  /** Interval in seconds */
  interval?: number
  /** Timeout in seconds */
  timeout?: number
  /** Retries before unhealthy */
  retries?: number
  /** Start period in seconds */
  startPeriod?: number
}

/**
 * Container information interface
 */
export interface StrictContainerInfo {
  /** Container ID */
  id: string
  /** Container name */
  name: string
  /** Container image */
  image: string
  /** Container state */
  state: ContainerState
  /** Container status */
  status: string
  /** Container creation time */
  created: Date
  /** Container ports */
  ports: PortBinding[]
  /** Container networks */
  networks: string[]
  /** Container labels */
  labels: Record<string, string>
}

/**
 * Container state enumeration
 */
export type ContainerState = 'running' | 'stopped' | 'paused' | 'restarting' | 'exited' | 'dead' | 'unknown'

/**
 * Port binding interface
 */
export interface PortBinding {
  /** Container port */
  containerPort: number
  /** Host port */
  hostPort?: number
  /** Host IP */
  hostIp?: string
  /** Protocol */
  protocol: 'tcp' | 'udp'
}

/**
 * Container statistics interface
 */
export interface StrictContainerStats {
  /** CPU usage percentage */
  cpu: number
  /** Memory usage */
  memory: {
    used: number
    limit: number
    percentage: number
  }
  /** Network I/O */
  network: {
    rx: number
    tx: number
  }
  /** Block I/O */
  blockIO: {
    read: number
    write: number
  }
  /** PIDs */
  pids?: number
}

/**
 * Image information interface
 */
export interface StrictImageInfo {
  /** Image ID */
  id: string
  /** Repository tags */
  tags: string[]
  /** Image size in bytes */
  size: number
  /** Creation time */
  created: Date
}

/**
 * Network information interface
 */
export interface StrictNetworkInfo {
  /** Network ID */
  id: string
  /** Network name */
  name: string
  /** Network driver */
  driver: string
  /** Network scope */
  scope: string
  /** Whether network is internal */
  internal: boolean
  /** Whether network is attachable */
  attachable: boolean
  /** Subnets */
  subnets: Subnet[]
}

/**
 * Subnet information
 */
export interface Subnet {
  /** Subnet CIDR */
  subnet: string
  /** Gateway IP */
  gateway: string
}

/**
 * Volume information interface
 */
export interface StrictVolumeInfo {
  /** Volume name */
  name: string
  /** Volume driver */
  driver: string
  /** Mount point */
  mountpoint: string
  /** Volume size in bytes */
  size?: number
  /** Volume labels */
  labels?: Record<string, string>
}

/**
 * Image pull progress interface
 */
export interface ImagePullProgress {
  /** Current status */
  status: string
  /** Progress percentage (0-100) */
  progress?: number
  /** Current progress detail */
  current?: number
  /** Total progress detail */
  total?: number
}

/**
 * System prune result interface
 */
export interface StrictPruneResult {
  /** Containers deleted */
  containersDeleted: number
  /** Images deleted */
  imagesDeleted: number
  /** Volumes deleted */
  volumesDeleted: number
  /** Networks deleted */
  networksDeleted: number
  /** Space reclaimed in bytes */
  spaceReclaimed: number
}

/**
 * Runtime detection result interface
 */
export interface RuntimeDetectionResult {
  /** Docker available */
  docker: boolean
  /** containerd available */
  containerd: boolean
  /** Lima available */
  lima: boolean
  /** Current runtime */
  current: 'docker' | 'containerd' | 'lima' | 'none'
}

/**
 * System information interface
 */
export interface SystemInfo {
  /** Operating system */
  os: {
    type: string
    platform: string
    arch: string
    version: string
  }
  /** Runtime information */
  runtime: {
    type: 'docker' | 'containerd' | 'lima'
    version: string
    apiVersion: string
  }
  /** Available runtimes */
  available: RuntimeDetectionResult
}

/**
 * Container runtime options interface
 */
export interface RuntimeOptions {
  /** Timeout for operations in milliseconds */
  timeout?: number
  /** Namespace for containerd */
  namespace?: string
  /** Debug mode */
  debug?: boolean
}

/**
 * Strict container runtime interface
 *
 * All runtime adapters must implement this interface.
 */
export interface IStrictContainerRuntime {
  /**
   * Get the runtime type
   */
  getRuntimeType(): 'docker' | 'containerd' | 'lima'

  /**
   * Get system information
   */
  getSystemInfo(): Promise<SystemInfo>

  /**
   * Detect available runtimes
   */
  detectAvailable(): Promise<RuntimeDetectionResult>

  /**
   * List all containers
   */
  listContainers(options?: { all?: boolean }): Promise<StrictContainerInfo[]>

  /**
   * Create and start a container
   */
  startContainer(config: StrictContainerConfig): Promise<string>

  /**
   * Stop a container
   */
  stopContainer(id: string, timeout?: number): Promise<void>

  /**
   * Remove a container
   */
  removeContainer(id: string, force?: boolean): Promise<void>

  /**
   * Restart a container
   */
  restartContainer(id: string, timeout?: number): Promise<void>

  /**
   * Get container details
   */
  inspectContainer(id: string): Promise<StrictContainerInfo>

  /**
   * Get container statistics
   */
  getContainerStats(id: string): Promise<StrictContainerStats>

  /**
   * Get container logs
   */
  getContainerLogs(id: string, options?: { tail?: number; follow?: boolean }): Promise<string>

  /**
   * List all images
   */
  listImages(): Promise<StrictImageInfo[]>

  /**
   * Pull an image
   */
  pullImage(name: string, onProgress?: (progress: ImagePullProgress) => void): Promise<void>

  /**
   * Check if an image exists
   */
  imageExists(name: string): Promise<boolean>

  /**
   * Remove an image
   */
  removeImage(id: string, force?: boolean): Promise<void>

  /**
   * List all networks
   */
  listNetworks(): Promise<StrictNetworkInfo[]>

  /**
   * Create a network
   */
  createNetwork(name: string, options?: { driver?: string; internal?: boolean; attachable?: boolean }): Promise<string>

  /**
   * Remove a network
   */
  removeNetwork(id: string): Promise<void>

  /**
   * List all volumes
   */
  listVolumes(): Promise<StrictVolumeInfo[]>

  /**
   * Create a volume
   */
  createVolume(name: string, options?: { driver?: string; labels?: Record<string, string> }): Promise<string>

  /**
   * Remove a volume
   */
  removeVolume(name: string, force?: boolean): Promise<void>

  /**
   * Prune unused resources
   */
  prune(options?: { containers?: boolean; images?: boolean; volumes?: boolean; networks?: boolean }): Promise<StrictPruneResult>
}
