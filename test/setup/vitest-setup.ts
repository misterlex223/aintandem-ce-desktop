/**
 * Vitest setup file for Renderer Process tests
 * This runs before all tests in the jsdom environment
 */

import '@testing-library/jest-dom'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// Cleanup after each test
afterEach(() => {
  cleanup()
})

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // Deprecated
    removeListener: vi.fn(), // Deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock ResizeObserver
class ResizeObserverMock {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
}

global.ResizeObserver = ResizeObserverMock

// Mock IntersectionObserver
class IntersectionObserverMock {
  root = null
  rootMargin = ''
  thresholds = []

  disconnect() {
    return vi.fn()
  }

  observe() {
    return vi.fn()
  }

  takeRecords() {
    return []
  }

  unobserve() {
    return vi.fn()
  }
}

global.IntersectionObserver = IntersectionObserverMock

// Mock Electron APIs that might be accessed in renderer
global.window.electron = {
  send: vi.fn(),
  receive: vi.fn(),
  invoke: vi.fn(),
}

// Mock contextBridge API
global.contextBridge = {
  exposeInMainWorld: vi.fn(),
}

// Mock IPC communication
const mockIPC = {
  send: vi.fn(),
  on: vi.fn(),
  removeListener: vi.fn(),
  invoke: vi.fn(),
}

global.window.ipcRenderer = mockIPC

// Suppress console errors in tests unless debugging
const originalError = console.error
beforeAll(() => {
  console.error = (...args: any[]) => {
    const errorMessage = args[0]
    if (
      typeof errorMessage === 'string' &&
      (errorMessage.includes('Warning:') ||
        errorMessage.includes('Error: Not implemented:') ||
        errorMessage.includes('Error:'))
    ) {
      return
    }
    originalError.call(console, ...args)
  }
})

afterAll(() => {
  console.error = originalError
})
