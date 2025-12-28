/**
 * Mock Containerd Runtime Adapter
 * Provides mock implementation for containerd container operations
 */

import { vi } from 'vitest'
import {
  generateContainerId,
  getMockContainer,
  type ContainerState,
  type MockContainer,
} from './docker-runtime.mock'

// Mock containers storage specific to containerd
export const mockContainerdContainers = new Map<string, MockContainer>()

// Helper to get a mock container
export function getContainerdContainer(name: string): MockContainer | undefined {
  for (const container of mockContainerdContainers.values()) {
    if (container.name === name || container.id === name) {
      return container
    }
  }
  return undefined
}

// Helper to start a mock container
export function startContainerdContainer(containerId: string): void {
  const container = mockContainerdContainers.get(containerId)
  if (container) {
    container.state = 'running'
    container.status = 'Running'
  }
}

// Helper to stop a mock container
export function stopContainerdContainer(containerId: string): void {
  const container = mockContainerdContainers.get(containerId)
  if (container) {
    container.state = 'stopped'
    container.status = 'Stopped'
  }
}

// Helper to remove a mock container
export function removeContainerdContainer(containerId: string): void {
  mockContainerdContainers.delete(containerId)
}

// Helper to get container logs (nerdctl style)
export function getContainerdLogs(containerId: string): string {
  const container = mockContainerdContainers.get(containerId)
  if (!container) {
    return `Error: container "${containerId}" does not exist`
  }
  return `[containerd logs for ${container.name}]\n2024-01-01T00:00:00Z INFO Starting service with containerd...\n2024-01-01T00:00:01Z INFO Service started successfully\n2024-01-01T00:00:02Z INFO Ready to accept connections`
}

// Reset all mocks
export function resetContainerdRuntime(): void {
  mockContainerdContainers.clear()
  // Add default test containers
  const testContainer: MockContainer = {
    id: generateContainerId(),
    name: 'kai-test-containerd',
    image: 'ghcr.io/aintandem/test:latest',
    state: 'exited',
    status: 'Created',
    ports: {},
    labels: {
      'com.kai-desktop.service': 'test',
      'com.kai-desktop.managed': 'true',
    },
  }
  mockContainerdContainers.set(testContainer.id, testContainer)
}

// Initialize mock runtime
resetContainerdRuntime()

// Mock containerd adapter implementation
export const mockContainerdAdapter = {
  name: 'containerd',
  isAvailable: vi.fn(async () => true),
  initialize: vi.fn(async () => {
    // Simulate initialization delay
    await new Promise((resolve) => setTimeout(resolve, 150))
    return true
  }),
  listContainers: vi.fn(async () => {
    await new Promise((resolve) => setTimeout(resolve, 75))
    return Array.from(mockContainerdContainers.values())
  }),
  getContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    return getContainerdContainer(id) || null
  }),
  startContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 120))
    startContainerdContainer(id)
    return true
  }),
  stopContainer: vi.fn(async (id: string, timeout = 10) => {
    await new Promise((resolve) => setTimeout(resolve, 120))
    stopContainerdContainer(id)
    return true
  }),
  restartContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 200))
    stopContainerdContainer(id)
    startContainerdContainer(id)
    return true
  }),
  removeContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 75))
    removeContainerdContainer(id)
    return true
  }),
  getContainerLogs: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    return getContainerdLogs(id)
  }),
  getContainerStats: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 75))
    const container = mockContainerdContainers.get(id)
    if (!container) {
      return null
    }
    return {
      name: container.name,
      id: container.id,
      cpuUsage: container.state === 'running' ? '3.2%' : '0%',
      memoryUsage: container.state === 'running' ? '128MB' : '0B',
      memoryPercent: container.state === 'running' ? '6.25' : '0',
      networkRx: container.state === 'running' ? '0.6MB' : '0B',
      networkTx: container.state === 'running' ? '0.4MB' : '0B',
    }
  }),
  exec: vi.fn(async (id: string, command: string[]) => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    return {
      exitCode: 0,
      output: `Executed: ${command.join(' ')}`,
    }
  }),
  cleanup: vi.fn(async () => {
    await new Promise((resolve) => setTimeout(resolve, 75))
    resetContainerdRuntime()
  }),
}

export default mockContainerdAdapter
