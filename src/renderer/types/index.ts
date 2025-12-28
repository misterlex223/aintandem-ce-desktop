/**
 * Renderer Type Definitions
 *
 * Shared TypeScript types for the renderer process.
 * These types match the interfaces used in the main process and preload layer.
 */

/**
 * Service status information
 */
export interface ServiceStatus {
  name: string
  displayName: string
  description: string
  status: 'running' | 'stopped' | 'starting' | 'stopping' | 'error' | 'unknown'
  health?: 'healthy' | 'unhealthy' | 'starting' | 'none'
  containerId?: string
  error?: string
  essential: boolean
  port?: number
}

/**
 * Container information
 */
export interface ContainerInfo {
  id: string
  name: string
  image: string
  state: string
  status: string
  created: Date | string
  ports: PortBinding[]
  networks?: string[]
  labels?: Record<string, string>
}

/**
 * Port binding
 */
export interface PortBinding {
  containerPort: number
  hostPort?: number
  hostIp?: string
  protocol: 'tcp' | 'udp'
}

/**
 * Container statistics
 */
export interface ContainerStats {
  cpu: number
  memory: {
    used: number
    limit: number
    percentage: number
  }
  network: {
    rx: number
    tx: number
  }
  blockIO: {
    read: number
    write: number
  }
  pids?: number
}

/**
 * Image information
 */
export interface ImageInfo {
  id: string
  tags: string[]
  size: number
  created: Date | string
}

/**
 * Network information
 */
export interface NetworkInfo {
  id: string
  name: string
  driver: string
  scope: string
  internal: boolean
  attachable: boolean
  subnets: Subnet[]
}

/**
 * Subnet information
 */
export interface Subnet {
  subnet: string
  gateway: string
}

/**
 * Volume information
 */
export interface VolumeInfo {
  name: string
  driver: string
  mountpoint: string
  size?: number
  labels?: Record<string, string>
}

/**
 * Service event
 */
export interface ServiceEvent {
  serviceName: string
  eventType: string
  data: ServiceEventData
}

/**
 * Service event data
 */
export interface ServiceEventData {
  message?: string
  image?: string
  progress?: number
  status?: string
  error?: string
  [key: string]: any
}

/**
 * Image pull progress phases
 */
export interface ImagePullProgress {
  allPhases?: {
    downloading: { progress: number; status: string }
    extracting: { progress: number; status: string }
    verifying: { progress: number; status: string }
  }
  message?: string
  image?: string
  progress?: number
  status?: string
}

/**
 * Configuration types
 */
export interface KaiConfig {
  setupCompleted: boolean
  setupVersion: string
  preferredRuntime: 'auto' | 'docker' | 'containerd' | 'lima'
  baseDirectory: string
  services: {
    orchestrator: {
      port: number
      nodeEnv: 'development' | 'production'
      username?: string
      password?: string
    }
    codeServer: {
      password: string
      port: number
    }
  }
  frontendUrl: string
  env: {
    dockerNetwork: string
    imageName: string
    enablePersistentAiSessions: boolean
    aiSessionMode: 'interactive' | 'batch'
    taskCompletionTimeout: number
    contextEnabled: boolean
    embeddingProvider: 'openai' | 'local'
    embeddingModel: string
    embeddingDimensions: number
    autoCaptureEnabled: boolean
    extractFactsEnabled: boolean
    userId: number
    groupId: number
  }
  ui: {
    theme: 'light' | 'dark' | 'system'
    startMinimized: boolean
    minimizeToTray: boolean
  }
  updates: {
    autoCheck: boolean
    autoDownload: boolean
    autoInstall: boolean
    channel: 'stable' | 'beta' | 'alpha'
  }
}

/**
 * Configuration validation result
 */
export interface ConfigValidationResult {
  valid: boolean
  errors: ConfigValidationError[]
}

/**
 * Configuration validation error
 */
export interface ConfigValidationError {
  field: string
  message: string
}

/**
 * Runtime detection result
 */
export interface RuntimeDetectionResult {
  docker: boolean
  containerd: boolean
  lima: boolean
  current: 'docker' | 'containerd' | 'lima' | 'none'
}

/**
 * System information
 */
export interface SystemInfo {
  os: {
    type: string
    platform: string
    arch: string
    version: string
  }
  runtime: {
    type: 'docker' | 'containerd' | 'lima'
    version: string
    apiVersion: string
  }
  available: RuntimeDetectionResult
}

/**
 * Update information
 */
export interface UpdateInfo {
  available: boolean
  version: string
  releaseNotes?: string
  releaseDate?: string
}

/**
 * Download progress
 */
export interface DownloadProgress {
  percent: number
  bytesPerSecond: number
  transferred: number
  total: number
}

/**
 * App information
 */
export interface AppInfo {
  name: string
  version: string
  description: string
  author: string
  license: string
  homepage: string
  repository: string
}
