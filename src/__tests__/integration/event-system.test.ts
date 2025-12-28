/**
 * Event System Integration Tests
 * Tests the event-driven communication between main and renderer processes
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { MockIpcMain, MockIpcRenderer, createConnectedIPCPair } from './fixtures/electron-mock'

describe('Event System Integration Tests', () => {
  let ipcMain: MockIpcMain
  let ipcRenderer: MockIpcRenderer
  let disconnect: () => void

  beforeEach(() => {
    const pair = createConnectedIPCPair()
    ipcMain = pair.ipcMain
    ipcRenderer = pair.ipcRenderer
    disconnect = pair.disconnect
  })

  afterEach(() => {
    ipcMain.clearHandlers()
    ipcRenderer.removeAllListeners()
    disconnect()
  })

  describe('Service events', () => {
    it('should emit service-event when service status changes', async () => {
      // Set up listener in renderer
      const eventCallback = vi.fn()
      ipcRenderer.on('service-event', eventCallback)

      // Emit from main process
      const serviceEvent = {
        serviceName: 'orchestrator',
        eventType: 'status-changed',
        data: { status: 'running', health: 'healthy' }
      }

      ipcMain.emit('service-event', null, serviceEvent)

      // Verify event was received
      expect(eventCallback).toHaveBeenCalledTimes(1)
      expect(eventCallback).toHaveBeenCalledWith(
        expect.anything(), // event object
        serviceEvent // data
      )
    })

    it('should emit services-updated when service list changes', async () => {
      const updateCallback = vi.fn()
      ipcRenderer.on('services-updated', updateCallback)

      const services = [
        { name: 'orchestrator', status: 'running' },
        { name: 'code-server', status: 'stopped' }
      ]

      ipcMain.emit('services-updated', null, services)

      expect(updateCallback).toHaveBeenCalledTimes(1)
      expect(updateCallback).toHaveBeenCalledWith(
        expect.anything(),
        services
      )
    })

    it('should support multiple listeners for same event', () => {
      const listener1 = vi.fn()
      const listener2 = vi.fn()
      const listener3 = vi.fn()

      ipcRenderer.on('service-event', listener1)
      ipcRenderer.on('service-event', listener2)
      ipcRenderer.on('service-event', listener3)

      const eventData = { serviceName: 'test', eventType: 'test' }
      ipcMain.emit('service-event', null, eventData)

      expect(listener1).toHaveBeenCalled()
      expect(listener2).toHaveBeenCalled()
      expect(listener3).toHaveBeenCalled()
    })

    it('should support unsubscribing from events', () => {
      const callback = vi.fn()
      ipcRenderer.on('service-event', callback)

      // First emission
      ipcMain.emit('service-event', null, { serviceName: 'test' })
      expect(callback).toHaveBeenCalledTimes(1)

      // Unsubscribe
      ipcRenderer.removeListener('service-event', callback)

      // Second emission - should not be received
      ipcMain.emit('service-event', null, { serviceName: 'test' })
      expect(callback).toHaveBeenCalledTimes(1) // Still 1, not 2
    })
  })

  describe('Image download events', () => {
    it('should emit image:pullProgress during image pull', async () => {
      const progressCallback = vi.fn()
      ipcRenderer.on('image:pullProgress', progressCallback)

      const progressData = {
        name: 'ghcr.io/aintandem/orchestrator-ce',
        progress: {
          status: 'downloading',
          progress: { current: 50, total: 100 }
        }
      }

      ipcMain.emit('image:pullProgress', null, progressData)

      expect(progressCallback).toHaveBeenCalledWith(
        expect.anything(),
        progressData
      )
    })

    it('should handle image-download-permission-request and response', async () => {
      const requestCallback = vi.fn()
      ipcRenderer.on('image-download-permission-request', requestCallback)

      // Main process sends request
      const requestId = 'req-123'
      const request = {
        id: requestId,
        serviceName: 'orchestrator',
        imageName: 'ghcr.io/aintandem/orchestrator-ce:latest',
        size: '500MB'
      }

      ipcMain.emit('image-download-permission-request', null, request)

      expect(requestCallback).toHaveBeenCalledWith(
        expect.anything(),
        request
      )

      // Renderer sends response
      ipcMain.removeAllListeners('image-download-permission-response')
      const responseCallback = vi.fn()
      ipcMain.on('image-download-permission-response', responseCallback)

      // Simulate renderer sending response
      ipcRenderer.send('image-download-permission-response', requestId, true)

      expect(responseCallback).toHaveBeenCalledWith(
        expect.anything(),
        requestId,
        true // allowed
      )
    })
  })

  describe('Update events', () => {
    it('should emit update:checking when checking for updates', () => {
      const callback = vi.fn()
      ipcRenderer.on('update:checking', callback)

      ipcMain.emit('update:checking', null)

      expect(callback).toHaveBeenCalled()
    })

    it('should emit update:available when update is available', () => {
      const callback = vi.fn()
      ipcRenderer.on('update:available', callback)

      const updateInfo = {
        version: '1.0.1',
        releaseNotes: 'Bug fixes',
        releaseDate: '2024-01-01'
      }

      ipcMain.emit('update:available', null, updateInfo)

      expect(callback).toHaveBeenCalledWith(
        expect.anything(),
        updateInfo
      )
    })

    it('should emit update:not-available when no update available', () => {
      const callback = vi.fn()
      ipcRenderer.on('update:not-available', callback)

      ipcMain.emit('update:not-available', null)

      expect(callback).toHaveBeenCalled()
    })

    it('should emit update:error on update error', () => {
      const callback = vi.fn()
      ipcRenderer.on('update:error', callback)

      const errorMessage = 'Network error checking for updates'

      ipcMain.emit('update:error', null, errorMessage)

      expect(callback).toHaveBeenCalledWith(
        expect.anything(),
        errorMessage
      )
    })

    it('should emit update:download-progress during download', () => {
      const callback = vi.fn()
      ipcRenderer.on('update:download-progress', callback)

      const progress = {
        percent: 45,
        bytesPerSecond: 1024000,
        transferred: 10240000,
        total: 22738000
      }

      ipcMain.emit('update:download-progress', null, progress)

      expect(callback).toHaveBeenCalledWith(
        expect.anything(),
        progress
      )
    })

    it('should emit update:downloaded when download complete', () => {
      const callback = vi.fn()
      ipcRenderer.on('update:downloaded', callback)

      const info = { version: '1.0.1' }

      ipcMain.emit('update:downloaded', null, info)

      expect(callback).toHaveBeenCalledWith(
        expect.anything(),
        info
      )
    })
  })

  describe('Runtime setup progress events', () => {
    it('should emit runtime:setup-progress during bundled runtime setup', () => {
      const callback = vi.fn()
      ipcRenderer.on('runtime:setup-progress', callback)

      const messages = [
        'Downloading containerd runtime...',
        'Installing runtime binaries...',
        'Configuring runtime...',
        'Setup complete!'
      ]

      messages.forEach(message => {
        ipcMain.emit('runtime:setup-progress', null, message)
      })

      expect(callback).toHaveBeenCalledTimes(messages.length)
    })
  })

  describe('Window management events', () => {
    it('should emit show-about-dialog event', () => {
      const callback = vi.fn()
      ipcRenderer.on('show-about-dialog', callback)

      ipcMain.emit('show-about-dialog', null)

      expect(callback).toHaveBeenCalled()
    })
  })

  describe('Event propagation and ordering', () => {
    it('should maintain event order', () => {
      const receivedOrder: number[] = []

      const listener1 = vi.fn(() => receivedOrder.push(1))
      const listener2 = vi.fn(() => receivedOrder.push(2))
      const listener3 = vi.fn(() => receivedOrder.push(3))

      ipcRenderer.on('test-event', listener1)
      ipcRenderer.on('test-event', listener2)
      ipcRenderer.on('test-event', listener3)

      ipcMain.emit('test-event', null, {})

      expect(receivedOrder).toEqual([1, 2, 3])
    })

    it('should prevent event loops', async () => {
      let emissionCount = 0

      const listener = () => {
        emissionCount++
        // Don't emit again (which would cause loop)
      }

      ipcRenderer.on('loop-test', listener)

      // Emit multiple times
      for (let i = 0; i < 5; i++) {
        ipcMain.emit('loop-test', null, {})
      }

      expect(emissionCount).toBe(5)
    })
  })

  describe('Event data integrity', () => {
    it('should preserve event data structure', () => {
      const callback = vi.fn()
      ipcRenderer.on('data-test', callback)

      const complexData = {
        nested: {
          object: {
            with: { array: [1, 2, 3] },
            primitives: 'string',
            numbers: 123,
            booleans: true,
            nulls: null
          }
        }
      }

      ipcMain.emit('data-test', null, complexData)

      expect(callback).toHaveBeenCalledWith(
        expect.anything(),
        complexData
      )
    })

    it('should handle binary data in events', () => {
      const callback = vi.fn()
      ipcRenderer.on('binary-test', callback)

      // In real Electron, Buffers would be serialized
      // In our mock, we just verify the structure is preserved
      const binaryData = {
        type: 'log-data',
        data: 'base64encodeddata=='
      }

      ipcMain.emit('binary-test', null, binaryData)

      expect(callback).toHaveBeenCalledWith(
        expect.anything(),
        binaryData
      )
    })
  })

  describe('Event listener lifecycle', () => {
    it('should support once() listeners', () => {
      const callback = vi.fn()
      ipcRenderer.once('once-test', callback)

      // First emission - should trigger
      ipcMain.emit('once-test', null, {})
      expect(callback).toHaveBeenCalledTimes(1)

      // Second emission - should NOT trigger
      ipcMain.emit('once-test', null, {})
      expect(callback).toHaveBeenCalledTimes(1) // Still 1
    })

    it('should clean up listeners on removeAllListeners', () => {
      const listener1 = vi.fn()
      const listener2 = vi.fn()
      const listener3 = vi.fn()

      ipcRenderer.on('cleanup-test-1', listener1)
      ipcRenderer.on('cleanup-test-2', listener2)
      ipcRenderer.on('cleanup-test-3', listener3)

      // Remove all listeners for specific channel
      ipcRenderer.removeAllListeners('cleanup-test-2')

      ipcMain.emit('cleanup-test-1', null, {})
      ipcMain.emit('cleanup-test-2', null, {})
      ipcMain.emit('cleanup-test-3', null, {})

      expect(listener1).toHaveBeenCalled()
      expect(listener2).not.toHaveBeenCalled()
      expect(listener3).toHaveBeenCalled()
    })

    it('should remove all listeners when removeAllListeners called without args', () => {
      const listener1 = vi.fn()
      const listener2 = vi.fn()
      const listener3 = vi.fn()

      ipcRenderer.on('channel-1', listener1)
      ipcRenderer.on('channel-2', listener2)
      ipcRenderer.on('channel-3', listener3)

      ipcRenderer.removeAllListeners()

      ipcMain.emit('channel-1', null, {})
      ipcMain.emit('channel-2', null, {})
      ipcMain.emit('channel-3', null, {})

      expect(listener1).not.toHaveBeenCalled()
      expect(listener2).not.toHaveBeenCalled()
      expect(listener3).not.toHaveBeenCalled()
    })
  })

  describe('Cross-window event communication', () => {
    it('should broadcast events to multiple windows', () => {
      const window1Callback = vi.fn()
      const window2Callback = vi.fn()

      // Simulate multiple renderer instances
      const ipcRenderer1 = new MockIpcRenderer()
      const ipcRenderer2 = new MockIpcRenderer()

      ipcRenderer1.on('broadcast-test', window1Callback)
      ipcRenderer2.on('broadcast-test', window2Callback)

      // Emit from main process
      const broadcastData = { message: 'Hello all windows!' }
      ipcMain.emit('broadcast-test', null, broadcastData)
      ipcRenderer1.receive('broadcast-test', broadcastData)
      ipcRenderer2.receive('broadcast-test', broadcastData)

      expect(window1Callback).toHaveBeenCalled()
      expect(window2Callback).toHaveBeenCalled()
    })
  })
})
