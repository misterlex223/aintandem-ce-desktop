/**
 * Mock Service Manager
 * Provides mock implementation for service management operations
 */

import { vi } from 'vitest'

export type ServiceStatus = 'running' | 'stopped' | 'starting' | 'stopping' | 'error' | 'unknown'

export interface ServiceHealth {
  name: string
  status: ServiceStatus
  healthy: boolean
  lastCheck: Date
  error?: string
  restartCount: number
}

export interface ServiceDependency {
  name: string
  status: ServiceStatus
  required: boolean
}

// Mock services state
export const mockServicesState = new Map<string, ServiceHealth>()

// Initial service definitions
export const initialServices: Array<{
  name: string
  containerName: string
  image: string
  ports: Record<string, string>
  enabled: boolean
  dependsOn: string[]
}> = [
  {
    name: 'orchestrator-ce',
    containerName: 'kai-orchestrator',
    image: 'ghcr.io/aintandem/ce-orchestrator:latest',
    ports: { '9900': '9900' },
    enabled: true,
    dependsOn: [],
  },
  {
    name: 'code-server',
    containerName: 'kai-code-server',
    image: 'ghcr.io/aintandem/code-server:latest',
    ports: { '8443': '8443' },
    enabled: true,
    dependsOn: ['orchestrator-ce'],
  },
]

// Initialize mock services
export function initializeMockServices(): void {
  mockServicesState.clear()
  const now = new Date()
  initialServices.forEach((service) => {
    mockServicesState.set(service.name, {
      name: service.name,
      status: 'stopped',
      healthy: false,
      lastCheck: now,
      restartCount: 0,
    })
  })
}

// Helper to get service health
export function getServiceHealth(name: string): ServiceHealth | undefined {
  return mockServicesState.get(name)
}

// Helper to update service status
export function updateServiceStatus(name: string, status: ServiceStatus, error?: string): void {
  const service = mockServicesState.get(name)
  if (service) {
    service.status = status
    service.healthy = status === 'running'
    service.lastCheck = new Date()
    if (error) {
      service.error = error
    }
  }
}

// Helper to increment restart count
export function incrementRestartCount(name: string): void {
  const service = mockServicesState.get(name)
  if (service) {
    service.restartCount += 1
  }
}

// Mock service manager implementation
export const mockServiceManager = {
  // Initialize service manager
  initialize: vi.fn(async () => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    initializeMockServices()
    return true
  }),

  // Get all services
  getServices: vi.fn(() => {
    return initialServices.map((service) => ({
      ...service,
      health: mockServicesState.get(service.name),
    }))
  }),

  // Get service by name
  getService: vi.fn((name: string) => {
    const service = initialServices.find((s) => s.name === name)
    if (!service) {
      return undefined
    }
    return {
      ...service,
      health: mockServicesState.get(name),
    }
  }),

  // Start service
  startService: vi.fn(async (name: string) => {
    await new Promise((resolve) => setTimeout(resolve, 500))
    updateServiceStatus(name, 'starting')
    await new Promise((resolve) => setTimeout(resolve, 500))
    updateServiceStatus(name, 'running')
    return true
  }),

  // Stop service
  stopService: vi.fn(async (name: string) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    updateServiceStatus(name, 'stopping')
    await new Promise((resolve) => setTimeout(resolve, 300))
    updateServiceStatus(name, 'stopped')
    return true
  }),

  // Restart service
  restartService: vi.fn(async (name: string) => {
    await new Promise((resolve) => setTimeout(resolve, 800))
    incrementRestartCount(name)
    updateServiceStatus(name, 'running')
    return true
  }),

  // Get service health
  getHealth: vi.fn((name: string) => {
    return getServiceHealth(name) || null
  }),

  // Get all services health
  getAllHealth: vi.fn(() => {
    return Array.from(mockServicesState.values())
  }),

  // Check service dependencies
  checkDependencies: vi.fn((name: string) => {
    const service = initialServices.find((s) => s.name === name)
    if (!service) {
      return { satisfied: false, missing: [], waiting: [] }
    }
    const missing: string[] = []
    const waiting: string[] = []

    service.dependsOn.forEach((depName) => {
      const depHealth = mockServicesState.get(depName)
      if (!depHealth) {
        missing.push(depName)
      } else if (depHealth.status !== 'running') {
        waiting.push(depName)
      }
    })

    return {
      satisfied: missing.length === 0 && waiting.length === 0,
      missing,
      waiting,
    }
  }),

  // Start all services in dependency order
  startAll: vi.fn(async () => {
    const startOrder = ['orchestrator-ce', 'code-server']
    for (const name of startOrder) {
      await mockServiceManager.startService(name)
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
    return true
  }),

  // Stop all services
  stopAll: vi.fn(async () => {
    const stopOrder = ['code-server', 'orchestrator-ce'] // Reverse dependency order
    for (const name of stopOrder) {
      await mockServiceManager.stopService(name)
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
    return true
  }),

  // Enable service
  enableService: vi.fn((name: string) => {
    const service = initialServices.find((s) => s.name === name)
    if (service) {
      service.enabled = true
      return true
    }
    return false
  }),

  // Disable service
  disableService: vi.fn((name: string) => {
    const service = initialServices.find((s) => s.name === name)
    if (service) {
      service.enabled = false
      return true
    }
    return false
  }),

  // Reset all service states
  reset: vi.fn(() => {
    initializeMockServices()
  }),

  // Cleanup
  cleanup: vi.fn(async () => {
    mockServicesState.clear()
  }),
}

// Initialize mock services
initializeMockServices()

export default mockServiceManager
