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

export class MockIpcMain extends EventEmitter {
  private handlers = new Map<string, (...args: any[]) => any>()

  constructor() {
    super()
  }

  // Mock ipcMain.handle
  handle(channel: string, listener: (...args: any[]) => any): void {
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
    return handler(null, ...args)
  }

  // Send an event (simulates renderer sending to main)
  send(channel: string, ...args: any[]): void {
    this.emit(channel, null, ...args)
  }

  // Check if handler exists
  hasHandler(channel: string): boolean {
    return this.handlers.has(channel)
  }

  // Get all registered channels
  getChannels(): string[] {
    return Array.from(this.handlers.keys())
  }

  // Remove all handlers
  clearHandlers(): void {
    this.handlers.clear()
  }
}

export class MockIpcRenderer extends EventEmitter {
  private listeners = new Map<string, Set<(...args: any[]) => void>>()

  constructor() {
    super()
  }

  // Mock ipcRenderer.invoke
  async invoke(channel: string, ...args: any[]): Promise<any> {
    // This will be connected to MockIpcMain in tests
    return this.emitWithReply(channel, ...args)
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
    this.emit(channel, ...args)
  }

  // Receive a message (simulates main process sending to renderer)
  receive(channel: string, ...args: any[]): void {
    this.emit(channel, null, ...args)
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
    this.on('internal-invoke', async (channel: string, ...args: any[]) => {
      try {
        const result = await ipcMain.invoke(channel, ...args)
        this.receive(`internal-reply-${channel}`, null, result)
      } catch (error) {
        this.receive(`internal-reply-${channel}`, error)
      }
    })

    ipcMain.onAny((event, channel, ...args: any[]) => {
      if (channel.startsWith('send-to-renderer-')) {
        this.receive(channel.replace('send-to-renderer-', ''), ...args)
      }
    })
  }

  // Internal method for invoke simulation
  private async emitWithReply(channel: string, ...args: any[]): Promise<any> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`ipcRenderer.invoke timeout for channel: ${channel}`))
      }, 5000)

      this.once(`internal-reply-${channel}`, (_event: any, result: any) => {
        clearTimeout(timeout)
        if (result instanceof Error) {
          reject(result)
        } else {
          resolve(result)
        }
      })

      this.emit('internal-invoke', channel, ...args)
    })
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
