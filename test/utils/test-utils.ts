/**
 * Test utility functions for kai-desktop testing
 */

import { render, RenderOptions } from '@testing-library/react'
import { ReactElement } from 'react'
import { vi } from 'vitest'

/**
 * Custom render function with providers
 */
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  // Add custom providers here as needed
  return render(ui, options)
}

/**
 * Wait for async operations to complete
 */
export async function waitFor(ms: number = 0): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Create a mock function with delay
 */
export function createDelayedMock<T extends (...args: any[]) => any>(
  fn?: T,
  delay: number = 100
): T {
  return ((async (...args: any[]) => {
    await new Promise((resolve) => setTimeout(resolve, delay))
    return fn?.(...args)
  }) as unknown) as T
}

/**
 * Mock Electron's IPC renderer
 */
export function mockIPCMessages(messages: Record<string, any>) {
  const originalInvoke = window.ipcRenderer?.invoke
  const originalSend = window.ipcRenderer?.send
  const originalOn = window.ipcRenderer?.on

  // Mock invoke
  if (window.ipcRenderer) {
    window.ipcRenderer.invoke = vi.fn(async (channel: string, ...args: any[]) => {
      if (messages[channel]) {
        await new Promise((resolve) => setTimeout(resolve, 50))
        return messages[channel](...args)
      }
      return null
    })

    // Mock send
    window.ipcRenderer.send = vi.fn((channel: string, ...args: any[]) => {
      if (messages[channel]) {
        messages[channel](...args)
      }
    })

    // Mock on
    window.ipcRenderer.on = vi.fn((channel: string, callback: any) => {
      // Store callback for later use
      return vi.fn()
    })
  }

  return () => {
    // Cleanup
    if (window.ipcRenderer) {
      if (originalInvoke) window.ipcRenderer.invoke = originalInvoke
      if (originalSend) window.ipcRenderer.send = originalSend
      if (originalOn) window.ipcRenderer.on = originalOn
    }
  }
}

/**
 * Mock context bridge API
 */
export function mockContextBridge(apis: Record<string, any>) {
  const mockExposeInMainWorld = vi.fn((name: string, api: any) => {
    ;(window as any)[name] = api
  })

  if (global.contextBridge) {
    global.contextBridge.exposeInMainWorld = mockExposeInMainWorld
  }

  // Expose provided APIs
  Object.entries(apis).forEach(([name, api]) => {
    mockExposeInMainWorld(name, api)
  })

  return mockExposeInMainWorld
}

/**
 * Create mock service data
 */
export function createMockService(overrides?: Partial<any>): any {
  return {
    name: 'test-service',
    containerName: 'kai-test',
    image: 'test:latest',
    ports: { '8080': '8080' },
    enabled: true,
    dependsOn: [],
    health: {
      name: 'test-service',
      status: 'running',
      healthy: true,
      lastCheck: new Date(),
      restartCount: 0,
    },
    ...overrides,
  }
}

/**
 * Create mock container data
 */
export function createMockContainer(overrides?: Partial<any>): any {
  return {
    id: 'container123',
    name: 'test-container',
    image: 'test:latest',
    state: 'running',
    status: 'Up 5 minutes',
    ports: { '8080/tcp': '0.0.0.0:8080' },
    labels: {
      'com.kai-desktop.service': 'test',
      'com.kai-desktop.managed': 'true',
    },
    ...overrides,
  }
}

/**
 * Mock console methods to suppress output
 */
export function suppressConsole() {
  const originalError = console.error
  const originalWarn = console.warn

  console.error = vi.fn()
  console.warn = vi.fn()

  return () => {
    console.error = originalError
    console.warn = originalWarn
  }
}

/**
 * Restore console methods
 */
export function restoreConsole() {
  // This is handled by the return function from suppressConsole
}

/**
 * Create a mock store/state
 */
export function createMockStore<T>(initialState: T) {
  let state = initialState
  const listeners = new Set<() => void>()

  return {
    getState: () => state,
    setState: (newState: Partial<T>) => {
      state = { ...state, ...newState }
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    reset: () => {
      state = initialState
    },
  }
}

/**
 * Wait for condition to be true
 */
export async function waitForCondition(
  condition: () => boolean,
  timeout: number = 5000,
  interval: number = 100
): Promise<void> {
  const startTime = Date.now()
  while (Date.now() - startTime < timeout) {
    if (condition()) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, interval))
  }
  throw new Error(`Condition not met within ${timeout}ms`)
}

/**
 * Mock fetch API
 */
export function mockFetch(responses: Record<string, any>) {
  const originalFetch = global.fetch

  global.fetch = vi.fn(async (url: string) => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    if (responses[url]) {
      return {
        ok: true,
        json: async () => responses[url],
        text: async () => JSON.stringify(responses[url]),
        status: 200,
        statusText: 'OK',
      } as Response
    }
    return {
      ok: false,
      status: 404,
      statusText: 'Not Found',
    } as Response
  })

  return () => {
    global.fetch = originalFetch
  }
}

/**
 * Generate a random string for testing
 */
export function randomString(length: number = 10): string {
  return Math.random().toString(36).substring(2, 2 + length)
}

/**
 * Create a mock error
 */
export function createMockError(message: string, code?: string): Error {
  const error = new Error(message)
  if (code) {
    ;(error as any).code = code
  }
  return error
}

/**
 * Batch async operations
 */
export async function batchAsync<T>(
  items: T[],
  operation: (item: T) => Promise<any>,
  batchSize: number = 5
): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize)
    await Promise.all(batch.map(operation))
  }
}
