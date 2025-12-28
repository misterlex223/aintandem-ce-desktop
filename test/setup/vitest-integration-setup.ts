/**
 * Vitest setup file for Integration tests
 * This runs before all integration tests
 */

import '@testing-library/jest-dom'
import { afterEach, vi, beforeAll } from 'vitest'
import { cleanup } from '@testing-library/react'

// Cleanup after each test
afterEach(() => {
  cleanup()
})

// Mock Electron APIs for integration tests
global.window.electron = {
  send: vi.fn(),
  receive: vi.fn(),
  invoke: vi.fn(),
}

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

// Setup before all tests
beforeAll(() => {
  // Additional integration test setup can go here
})

// Suppress console output
const originalError = console.error
beforeAll(() => {
  console.error = (...args: any[]) => {
    const errorMessage = args[0]
    if (
      typeof errorMessage === 'string' &&
      (errorMessage.includes('Warning:') || errorMessage.includes('Error:'))
    ) {
      return
    }
    originalError.call(console, ...args)
  }
})

afterAll(() => {
  console.error = originalError
})
