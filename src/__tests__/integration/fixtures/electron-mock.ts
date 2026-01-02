/**
 * Electron Mock for Integration Testing
 * Provides mock implementations of Electron APIs for testing IPC communication
 */

import { EventEmitter } from 'events'

export interface MockWebContents {
  send: (channel: string, ...args: any[]) => void
  on: (channel: string, listener: (...args: any[]) => void) => void
  removeListener: (channel: string, listener: (...args: any[]) => void) => void
  id: number
}

// Dangerous channels that should never be allowed
const DANGEROUS_CHANNELS = new Set([
  'eval',
  'execute',
  'shell:execute',
  'shell:command',
  'fs:writeFile',
  'fs:readFile',
  'fs:delete',
  'require:main',
  '__proto__',
  'constructor',
  'prototype',
])

// Event channels that should be allowed
const SAFE_EVENT_CHANNELS = new Set([
  'runtime:setup-progress',
  'image:pullProgress',
  'service-event',
  'services-updated',
  'image-download-permission-request',
  'update:checking',
  'update:available',
  'update:not-available',
  'update:error',
  'update:download-progress',
  'update:downloaded',
  'show-about-dialog',
])

export class MockIpcMain extends EventEmitter {
  private handlers = new Map<string, (...args: any[]) => any>()
  private connectedRenderers: MockIpcRenderer[] = []
  private eventListeners = new Map<string, Set<(...args: any[]) => void>>()

  constructor() {
    super()
  }

  // Mock ipcMain.handle
  handle(channel: string, listener: (...args: any[]) => any): void {
    // Silently ignore dangerous channels - don't register them at all
    if (DANGEROUS_CHANNELS.has(channel)) {
      return
    }
    this.handlers.set(channel, listener)
  }

  // Mock ipcMain.handleOnce
  handleOnce(channel: string, listener: (...args: any[]) => any): void {
    const wrappedListener = (...args: any[]) => {
      this.handlers.delete(channel)
      return listener(...args)
    }
    this.handlers.set(channel, wrappedListener)
  }

  // Mock ipcMain.on
  on(channel: string, listener: (...args: any[]) => void): void {
    // Only allow safe event channels - block dangerous ones
    if (DANGEROUS_CHANNELS.has(channel)) {
      return // Silently ignore dangerous event channels
    }
    if (!this.eventListeners.has(channel)) {
      this.eventListeners.set(channel, new Set())
    }
    this.eventListeners.get(channel)!.add(listener)
    super.on(channel, listener)
  }

  // Mock ipcMain.removeListener
  removeListener(channel: string, listener: (...args: any[]) => void): void {
    super.removeListener(channel, listener)
  }

  // Mock ipcMain.removeAllListeners
  removeAllListeners(channel?: string): void {
    if (channel) {
      super.removeAllListeners(channel)
    } else {
      super.removeAllListeners()
    }
  }

  // Override emit to forward to connected renderers
  emit(channel: string, ...args: any[]): boolean {
    // Create a mock event object for ipcMain listeners
    const mockEvent = {
      sender: null,
      channelId: channel,
      returnValue: undefined
    }

    // Skip the first arg if it's null (it's typically the event placeholder)
    const dataArgs = (args.length > 0 && args[0] === null) ? args.slice(1) : args

    // First call the original EventEmitter emit with proper event object
    const result = super.emit(channel, mockEvent, ...dataArgs)

    // Forward to all connected renderers
    for (const renderer of this.connectedRenderers) {
      renderer.receive(channel, ...args)
    }

    return result
  }

  // Add a renderer to forward events to
  connectRenderer(renderer: MockIpcRenderer): void {
    this.connectedRenderers.push(renderer)
  }

  // Remove a renderer
  disconnectRenderer(renderer: MockIpcRenderer): void {
    const index = this.connectedRenderers.indexOf(renderer)
    if (index !== -1) {
      this.connectedRenderers.splice(index, 1)
    }
  }

  // Mock ipcMain.onAny (for wildcard event listening)
  onAny(listener: (...args: any[]) => void): void {
    this.on('wildcard', listener)
  }

  // Invoke a handler (simulates ipcRenderer.invoke)
  async invoke(channel: string, ...args: any[]): Promise<any> {
    const handler = this.handlers.get(channel)
    if (!handler) {
      throw new Error(`No handler registered for channel: ${channel}`)
    }
    // Check if first arg is an event object (has senderId or other event-like properties)
    const eventArg = args.length > 0 && typeof args[0] === 'object' && args[0] !== null && 'senderId' in args[0]
      ? args[0]
      : { senderId: null }

    const dataArgs = eventArg !== args[0] ? args : args.slice(1)
    return handler(eventArg, ...dataArgs)
  }

  // Send an event (simulates renderer sending to main)
  send(channel: string, ...args: any[]): void {
    this.emit(channel, null, ...args)
  }

  // Check if handler exists
  hasHandler(channel: string): boolean {
    return this.handlers.has(channel)
  }

  // Get all registered channels (both handlers and event listeners)
  getChannels(): string[] {
    const handlerChannels = Array.from(this.handlers.keys())
    const eventChannels = Array.from(this.eventListeners.keys())
    return [...new Set([...handlerChannels, ...eventChannels])]
  }

  // Get all event names (for event listeners, not handlers)
  eventNames(): string[] {
    return Array.from(this.eventListeners.keys())
  }

  // Remove all handlers
  clearHandlers(): void {
    this.handlers.clear()
  }
}

export class MockIpcRenderer extends EventEmitter {
  private listeners = new Map<string, Set<(...args: any[]) => void>>()
  private ipcMain: MockIpcMain | null = null

  constructor() {
    super()
  }

  // Mock ipcRenderer.invoke
  async invoke(channel: string, ...args: any[]): Promise<any> {
    if (!this.ipcMain) {
      throw new Error('MockIpcRenderer not connected to MockIpcMain. Call connectToIpcMain() first.')
    }
    return this.ipcMain.invoke(channel, ...args)
  }

  // Mock ipcRenderer.on
  on(channel: string, listener: (...args: any[]) => void): void {
    if (!this.listeners.has(channel)) {
      this.listeners.set(channel, new Set())
    }
    this.listeners.get(channel)!.add(listener)
    super.on(channel, listener)
  }

  // Mock ipcRenderer.once
  once(channel: string, listener: (...args: any[]) => void): void {
    const wrappedListener = (...args: any[]) => {
      this.removeListener(channel, wrappedListener)
      listener(...args)
    }
    this.on(channel, wrappedListener)
  }

  // Mock ipcRenderer.removeListener
  removeListener(channel: string, listener: (...args: any[]) => void): void {
    const channelListeners = this.listeners.get(channel)
    if (channelListeners) {
      channelListeners.delete(listener)
      if (channelListeners.size === 0) {
        this.listeners.delete(channel)
      }
    }
    super.removeListener(channel, listener)
  }

  // Mock ipcRenderer.removeAllListeners
  removeAllListeners(channel?: string): void {
    if (channel) {
      this.listeners.delete(channel)
      super.removeAllListeners(channel)
    } else {
      this.listeners.clear()
      super.removeAllListeners()
    }
  }

  // Mock ipcRenderer.send
  send(channel: string, ...args: any[]): void {
    // If connected to ipcMain, forward the send to it
    if (this.ipcMain) {
      this.ipcMain.emit(channel, null, ...args)
    }
    // Also emit locally for any local listeners
    this.emit(channel, ...args)
  }

  // Receive a message (simulates main process sending to renderer)
  receive(channel: string, ...args: any[]): void {
    // Create a mock event object
    const mockEvent = {
      sender: null,
      channelId: channel,
      returnValue: undefined
    }

    // Skip the first arg if it's null (it's typically the event placeholder from ipcMain.emit)
    const dataArgs = (args.length > 0 && args[0] === null) ? args.slice(1) : args

    this.emit(channel, mockEvent, ...dataArgs)
  }

  // Check if listener exists
  hasListener(channel: string): boolean {
    return this.listeners.has(channel) && this.listeners.get(channel)!.size > 0
  }

  // Get all channels with listeners
  getChannels(): string[] {
    return Array.from(this.listeners.keys())
  }

  // Helper method to connect to MockIpcMain
  connectToIpcMain(ipcMain: MockIpcMain): void {
    this.ipcMain = ipcMain

    // Register this renderer with ipcMain for event forwarding
    ipcMain.connectRenderer(this)
  }
}

export class MockBrowserWindow extends EventEmitter {
  public webContents: MockWebContents
  public id: number
  public isDestroyed: boolean = false
  private _closed: boolean = false

  constructor(options: any = {}) {
    super()
    this.id = Math.floor(Math.random() * 1000000)
    this.webContents = this.createMockWebContents()
  }

  private createMockWebContents(): MockWebContents {
    const listeners = new Map<string, Set<(...args: any[]) => void>>()

    return {
      send: (channel: string, ...args: any[]) => {
        this.emit('webContents-send', channel, ...args)
      },
      on: (channel: string, listener: (...args: any[]) => void) => {
        if (!listeners.has(channel)) {
          listeners.set(channel, new Set())
        }
        listeners.get(channel)!.add(listener)
      },
      removeListener: (channel: string, listener: (...args: any[]) => void) => {
        const channelListeners = listeners.get(channel)
        if (channelListeners) {
          channelListeners.delete(listener)
        }
      },
      id: this.id
    }
  }

  destroy(): void {
    this.isDestroyed = true
    this._closed = true
    this.emit('closed')
  }

  isClosed(): boolean {
    return this._closed
  }

  close(): void {
    this.destroy()
  }

  show(): void {
    this.emit('show')
  }

  hide(): void {
    this.emit('hide')
  }

  minimize(): void {
    this.emit('minimize')
  }

  maximize(): void {
    this.emit('maximize')
  }

  setBounds(bounds: { x?: number; y?: number; width?: number; height?: number }): void {
    this.emit('bounds-changed', bounds)
  }

  getSize(): [number, number] {
    return [800, 600]
  }

  setPosition(x: number, y: number): void {
    this.emit('position-changed', { x, y })
  }

  getPosition(): [number, number] {
    return [100, 100]
  }

  setTitle(title: string): void {
    this.emit('title-changed', title)
  }
}

// Factory function to create connected IPC pair
export function createConnectedIPCPair(): {
  ipcMain: MockIpcMain
  ipcRenderer: MockIpcRenderer
  disconnect: () => void
} {
  const ipcMain = new MockIpcMain()
  const ipcRenderer = new MockIpcRenderer()

  ipcRenderer.connectToIpcMain(ipcMain)

  const disconnect = () => {
    ipcMain.clearHandlers()
    ipcRenderer.removeAllListeners()
  }

  return { ipcMain, ipcRenderer, disconnect }
}

// Context bridge mock
export class MockContextBridge {
  private exposedAPIs = new Map<string, any>()

  exposeInMainWorld(name: string, api: any): void {
    this.exposedAPIs.set(name, api)
  }

  getExposedAPI(name: string): any {
    return this.exposedAPIs.get(name)
  }

  hasExposedAPI(name: string): boolean {
    return this.exposedAPIs.has(name)
  }
}
