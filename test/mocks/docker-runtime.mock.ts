/**
 * Mock Docker Runtime Adapter
 * Provides mock implementation for Docker container operations
 */

import { vi } from 'vitest'

export type ContainerState = 'running' | 'stopped' | 'paused' | 'exited'

export interface MockContainer {
  id: string
  name: string
  image: string
  state: ContainerState
  status: string
  ports: { [key: string]: string }
  labels: { [key: string]: string }
}

export interface MockService {
  name: string
  containerName: string
  image: string
  ports: { [key: string]: string }
  labels: { [key: string]: string }
  enabled: boolean
  dependsOn: string[]
}

// Mock containers storage
export const mockContainers = new Map<string, MockContainer>()

// Mock services storage
export const mockServices: MockService[] = [
  {
    name: 'orchestrator-ce',
    containerName: 'kai-orchestrator',
    image: 'ghcr.io/aintandem/orchestrator-ce:latest',
    ports: {
      '9900': '9900',
    },
    labels: {
      'com.kai-desktop.service': 'orchestrator-ce',
      'com.kai-desktop.managed': 'true',
    },
    enabled: true,
    dependsOn: [],
  },
  {
    name: 'code-server',
    containerName: 'kai-code-server',
    image: 'ghcr.io/aintandem/code-server:latest',
    ports: {
      '8443': '8443',
    },
    labels: {
      'com.kai-desktop.service': 'code-server',
      'com.kai-desktop.managed': 'true',
    },
    enabled: true,
    dependsOn: ['orchestrator-ce'],
  },
]

// Helper to generate container IDs
export function generateContainerId(): string {
  return `mock_${Math.random().toString(36).substring(2, 14)}`
}

// Helper to get a mock container
export function getMockContainer(name: string): MockContainer | undefined {
  for (const container of mockContainers.values()) {
    if (container.name === name || container.id === name) {
      return container
    }
  }
  return undefined
}

// Helper to create a mock container
export function createMockContainer(service: MockService): MockContainer {
  const container: MockContainer = {
    id: generateContainerId(),
    name: service.containerName,
    image: service.image,
    state: 'exited',
    status: 'Created',
    ports: service.ports,
    labels: service.labels,
  }
  mockContainers.set(container.id, container)
  return container
}

// Helper to start a mock container
export function startMockContainer(containerId: string): void {
  const container = mockContainers.get(containerId)
  if (container) {
    container.state = 'running'
    container.status = 'Up'
  }
}

// Helper to stop a mock container
export function stopMockContainer(containerId: string): void {
  const container = mockContainers.get(containerId)
  if (container) {
    container.state = 'exited'
    container.status = 'Exited (0)'
  }
}

// Helper to remove a mock container
export function removeMockContainer(containerId: string): void {
  mockContainers.delete(containerId)
}

// Helper to get container logs
export function getMockContainerLogs(containerId: string): string {
  const container = mockContainers.get(containerId)
  if (!container) {
    return `Error: No such container: ${containerId}`
  }
  return `[Mock Logs for ${container.name}]\n2024-01-01T00:00:00Z INFO Starting service...\n2024-01-01T00:00:01Z INFO Service started successfully\n2024-01-01T00:00:02Z INFO Ready to accept connections`
}

// Helper to get container stats
export function getMockContainerStats(containerId: string): any {
  const container = mockContainers.get(containerId)
  if (!container) {
    return null
  }
  return {
    name: container.name,
    id: container.id,
    cpuUsage: container.state === 'running' ? '5.5%' : '0%',
    memoryUsage: container.state === 'running' ? '256MB' : '0B',
    memoryPercent: container.state === 'running' ? '12.5' : '0',
    networkRx: container.state === 'running' ? '1.2MB' : '0B',
    networkTx: container.state === 'running' ? '0.8MB' : '0B',
  }
}

// Reset all mocks
export function resetMockRuntime(): void {
  mockContainers.clear()
  // Create initial containers for services
  mockServices.forEach((service) => {
    if (service.enabled) {
      createMockContainer(service)
    }
  })
}

// Initialize mock runtime
resetMockRuntime()

// Mock Docker adapter implementation
export const mockDockerAdapter = {
  name: 'docker',
  isAvailable: vi.fn(async () => true),
  initialize: vi.fn(async () => {
    // Simulate initialization delay
    await new Promise((resolve) => setTimeout(resolve, 100))
    return true
  }),
  listContainers: vi.fn(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    return Array.from(mockContainers.values())
  }),
  getContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    return getMockContainer(id) || null
  }),
  startContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    startMockContainer(id)
    return true
  }),
  stopContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    stopMockContainer(id)
    return true
  }),
  restartContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 150))
    stopMockContainer(id)
    startMockContainer(id)
    return true
  }),
  removeContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    removeMockContainer(id)
    return true
  }),
  getContainerLogs: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    return getMockContainerLogs(id)
  }),
  getContainerStats: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    return getMockContainerStats(id)
  }),
  cleanup: vi.fn(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    resetMockRuntime()
  }),
}

export default mockDockerAdapter
