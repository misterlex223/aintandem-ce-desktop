/**
 * Mock Lima Runtime Adapter
 * Provides mock implementation for Lima VM and container operations
 */

import { vi } from 'vitest'
import {
  generateContainerId,
  type MockContainer,
} from './docker-runtime.mock'

// Lima VM state
export interface LimaVMState {
  name: string
  status: 'Running' | 'Stopped' | 'Stopped (Incorrectly)' | 'Unknown'
  arch: string
  cpus: number
  memory: number
  disk: number
  dir: string
}

// Mock Lima VMs
export const mockLimaVMs: Map<string, LimaVMState> = new Map([
  [
    'kai-desktop',
    {
      name: 'kai-desktop',
      status: 'Running',
      arch: 'aarch64',
      cpus: 4,
      memory: 8,
      disk: 100,
      dir: '/Users/test/.lima/kai-desktop',
    },
  ],
])

// Mock containers in Lima (using nerdctl)
export const mockLimaContainers = new Map<string, MockContainer>()

// Helper to get Lima VM state
export function getLimaVM(name: string): LimaVMState | undefined {
  return mockLimaVMs.get(name)
}

// Helper to start Lima VM
export function startLimaVM(name: string): boolean {
  const vm = mockLimaVMs.get(name)
  if (vm) {
    vm.status = 'Running'
    return true
  }
  return false
}

// Helper to stop Lima VM
export function stopLimaVM(name: string): boolean {
  const vm = mockLimaVMs.get(name)
  if (vm) {
    vm.status = 'Stopped'
    return true
  }
  return false
}

// Helper to get Lima container
export function getLimaContainer(id: string): MockContainer | undefined {
  for (const container of mockLimaContainers.values()) {
    if (container.name === id || container.id === id) {
      return container
    }
  }
  return undefined
}

// Helper to start Lima container
export function startLimaContainer(containerId: string): void {
  const container = mockLimaContainers.get(containerId)
  if (container) {
    container.state = 'running'
    container.status = 'Up'
  }
}

// Helper to stop Lima container
export function stopLimaContainer(containerId: string): void {
  const container = mockLimaContainers.get(containerId)
  if (container) {
    container.state = 'exited'
    container.status = 'Exited'
  }
}

// Helper to get Lima container logs
export function getLimaContainerLogs(containerId: string): string {
  const container = mockLimaContainers.get(containerId)
  if (!container) {
    return `Error: container "${containerId}" does not exist in Lima VM`
  }
  return `[Lima/nerdctl logs for ${container.name}]\n2024-01-01T00:00:00Z INFO Starting service in Lima VM...\n2024-01-01T00:00:01Z INFO Service started successfully\n2024-01-01T00:00:02Z INFO Ready to accept connections`
}

// Reset Lima mocks
export function resetLimaRuntime(): void {
  mockLimaVMs.clear()
  mockLimaContainers.clear()

  // Add default VM
  mockLimaVMs.set('kai-desktop', {
    name: 'kai-desktop',
    status: 'Running',
    arch: 'aarch64',
    cpus: 4,
    memory: 8,
    disk: 100,
    dir: '/Users/test/.lima/kai-desktop',
  })

  // Add test container
  const testContainer: MockContainer = {
    id: generateContainerId(),
    name: 'kai-test-lima',
    image: 'ghcr.io/aintandem/test:latest',
    state: 'running',
    status: 'Up',
    ports: {},
    labels: {
      'com.kai-desktop.service': 'test',
      'com.kai-desktop.managed': 'true',
    },
  }
  mockLimaContainers.set(testContainer.id, testContainer)
}

// Initialize
resetLimaRuntime()

// Mock Lima adapter implementation
export const mockLimaAdapter = {
  name: 'lima',
  isAvailable: vi.fn(async () => {
    // Check if running on macOS
    return process.platform === 'darwin'
  }),
  initialize: vi.fn(async () => {
    // Simulate starting Lima VM
    await new Promise((resolve) => setTimeout(resolve, 2000))
    return true
  }),
  getVMStatus: vi.fn(async (name: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    return getLimaVM(name) || null
  }),
  listVMs: vi.fn(async () => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    return Array.from(mockLimaVMs.values())
  }),
  startVM: vi.fn(async (name: string) => {
    await new Promise((resolve) => setTimeout(resolve, 2000))
    return startLimaVM(name)
  }),
  stopVM: vi.fn(async (name: string) => {
    await new Promise((resolve) => setTimeout(resolve, 2000))
    return stopLimaVM(name)
  }),
  listContainers: vi.fn(async () => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    return Array.from(mockLimaContainers.values())
  }),
  getContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 75))
    return getLimaContainer(id) || null
  }),
  startContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 150))
    startLimaContainer(id)
    return true
  }),
  stopContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 150))
    stopLimaContainer(id)
    return true
  }),
  restartContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 250))
    stopLimaContainer(id)
    startLimaContainer(id)
    return true
  }),
  removeContainer: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    mockLimaContainers.delete(id)
    return true
  }),
  getContainerLogs: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    return getLimaContainerLogs(id)
  }),
  getContainerStats: vi.fn(async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    const container = mockLimaContainers.get(id)
    if (!container) {
      return null
    }
    return {
      name: container.name,
      id: container.id,
      cpuUsage: container.state === 'running' ? '4.0%' : '0%',
      memoryUsage: container.state === 'running' ? '192MB' : '0B',
      memoryPercent: container.state === 'running' ? '9.4' : '0',
      networkRx: container.state === 'running' ? '0.9MB' : '0B',
      networkTx: container.state === 'running' ? '0.6MB' : '0B',
    }
  }),
  exec: vi.fn(async (vmName: string, command: string[]) => {
    await new Promise((resolve) => setTimeout(resolve, 150))
    return {
      exitCode: 0,
      output: `[Lima exec on ${vmName}]: ${command.join(' ')}`,
    }
  }),
  cleanup: vi.fn(async () => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    resetLimaRuntime()
  }),
}

export default mockLimaAdapter
