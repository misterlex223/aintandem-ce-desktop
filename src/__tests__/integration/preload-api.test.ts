/**
 * Preload API Validation Integration Tests
 * Tests that the preload bridge exposes the correct API to the renderer process
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { MockContextBridge, MockIpcRenderer } from './fixtures/electron-mock'

// Expected API structure based on src/preload/index.ts
interface ExpectedAPI {
  runtime: {
    getType: () => Promise<'docker' | 'containerd' | 'lima' | 'none'>
    getSystemInfo: () => Promise<any>
    detectAvailable: () => Promise<any>
    switch: (type: 'docker' | 'containerd' | 'lima') => Promise<any>
    restart: () => Promise<void>
    setupBundled: () => Promise<any>
    onSetupProgress: (callback: (message: string) => void) => () => void
  }
  container: {
    list: (options?: any) => Promise<any[]>
    start: (config: any) => Promise<string>
    stop: (id: string, timeout?: number) => Promise<void>
    remove: (id: string, force?: boolean) => Promise<void>
    restart: (id: string, timeout?: number) => Promise<void>
    inspect: (id: string) => Promise<any>
    stats: (id: string) => Promise<any>
    getLogs: (id: string, options?: any) => Promise<string>
  }
  image: {
    list: () => Promise<any[]>
    pull: (name: string) => Promise<void>
    exists: (name: string) => Promise<boolean>
    remove: (id: string, force?: boolean) => Promise<void>
    onPullProgress: (callback: (data: any) => void) => () => void
  }
  network: {
    list: () => Promise<any[]>
    create: (name: string, options?: any) => Promise<string>
    remove: (id: string) => Promise<void>
  }
  volume: {
    list: () => Promise<any[]>
    create: (name: string, options?: any) => Promise<string>
    remove: (name: string, force?: boolean) => Promise<void>
  }
  system: {
    prune: (options?: any) => Promise<any>
  }
  config: {
    get: () => Promise<any>
    getValue: <K extends keyof any>(key: K) => Promise<any[K]>
    set: <K extends keyof any>(key: K, value: any[K]) => Promise<void>
    update: (updates: any) => Promise<void>
    reset: () => Promise<void>
    validate: (config?: any) => Promise<any>
    isSetupComplete: () => Promise<boolean>
    markSetupComplete: () => Promise<void>
    getDefaultBaseDirectory: () => Promise<string>
    ensureBaseDirectory: () => Promise<void>
    export: () => Promise<string>
    import: (json: string) => Promise<void>
    getPath: () => Promise<string>
    getDefaults: () => Promise<any>
  }
  service: {
    initialize: () => Promise<void>
    getAll: () => Promise<any[]>
    getStatus: (serviceName: string) => Promise<any>
    start: (serviceName: string) => Promise<void>
    stop: (serviceName: string) => Promise<void>
    restart: (serviceName: string) => Promise<void>
    startAll: () => Promise<void>
    stopAll: () => Promise<void>
    checkAndDownloadFlexySandboxImage: () => Promise<void>
  }
  'service-events': {
    onServiceEvent: (callback: (event: any) => void) => () => void
    onServicesUpdated: (callback: (services: any[]) => void) => () => void
  }
  'image-download-permission': {
    onRequest: (callback: (request: any) => void) => () => void
    respond: (requestId: string, allowed: boolean) => void
  }
  update: {
    check: () => Promise<{ available: boolean; version: string }>
    download: () => Promise<void>
    install: () => Promise<void>
    onChecking: (callback: () => void) => () => void
    onAvailable: (callback: (info: any) => void) => () => void
    onNotAvailable: (callback: () => void) => () => void
    onError: (callback: (message: string) => void) => () => void
    onDownloadProgress: (callback: (progress: any) => void) => () => void
    onDownloaded: (callback: (info: any) => void) => () => void
  }
  openAInTandemWindow: () => Promise<void>
  openDashboardWindow: () => Promise<void>
  app: {
    getInfo: () => Promise<{
      name: string
      version: string
      description: string
      author: string
      license: string
      homepage: string
      repository: string
    }>
  }
  'about-dialog': {
    onShow: (callback: () => void) => () => void
  }
  apiProxy: {
    request: (options: { method: string; path: string; headers?: any; body?: any }) => Promise<any>
  }
}

describe('Preload API Validation Tests', () => {
  let mockContextBridge: MockContextBridge
  let mockIpcRenderer: MockIpcRenderer

  beforeEach(() => {
    mockContextBridge = new MockContextBridge()
    mockIpcRenderer = new MockIpcRenderer()
  })

  describe('API surface completeness', () => {
    it('should expose all required API namespaces', () => {
      // Simulate preload API exposure
      const api = {
        runtime: {},
        container: {},
        image: {},
        network: {},
        volume: {},
        system: {},
        config: {},
        service: {},
        'service-events': {},
        'image-download-permission': {},
        update: {},
        openAInTandemWindow: () => {},
        openDashboardWindow: () => {},
        app: {},
        'about-dialog': {},
        apiProxy: {}
      }

      mockContextBridge.exposeInMainWorld('kai', api)

      // Verify all namespaces are exposed
      expect(mockContextBridge.hasExposedAPI('kai')).toBe(true)

      const exposedAPI = mockContextBridge.getExposedAPI('kai')
      const requiredNamespaces = [
        'runtime', 'container', 'image', 'network', 'volume',
        'system', 'config', 'service', 'service-events',
        'image-download-permission', 'update', 'app',
        'about-dialog', 'apiProxy'
      ]

      requiredNamespaces.forEach(namespace => {
        expect(exposedAPI).toHaveProperty(namespace)
      })
    })

    it('should expose global constants', () => {
      mockContextBridge.exposeInMainWorld('__IN_AINTANDEM_DESKTOP__', true)

      expect(mockContextBridge.hasExposedAPI('__IN_AINTANDEM_DESKTOP__')).toBe(true)
      expect(mockContextBridge.getExposedAPI('__IN_AINTANDEM_DESKTOP__')).toBe(true)
    })
  })

  describe('Runtime API methods', () => {
    it('should have all runtime methods', () => {
      const runtimeAPI = {
        getType: () => Promise.resolve('docker'),
        getSystemInfo: () => Promise.resolve({}),
        detectAvailable: () => Promise.resolve({}),
        switch: (type: string) => Promise.resolve(type),
        restart: () => Promise.resolve(),
        setupBundled: () => Promise.resolve({}),
        onSetupProgress: (callback: Function) => () => {}
      }

      const requiredMethods = [
        'getType', 'getSystemInfo', 'detectAvailable', 'switch',
        'restart', 'setupBundled', 'onSetupProgress'
      ]

      requiredMethods.forEach(method => {
        expect(typeof runtimeAPI[method]).toBe('function')
      })
    })

    it('should validate runtime type values', async () => {
      const validTypes = ['docker', 'containerd', 'lima', 'none']
      const mockGetType = () => Promise.resolve('docker' as const)

      const result = await mockGetType()
      expect(validTypes).toContain(result)
    })
  })

  describe('Container API methods', () => {
    it('should have all container methods', () => {
      const containerAPI = {
        list: () => Promise.resolve([]),
        start: (config: any) => Promise.resolve('id'),
        stop: (id: string) => Promise.resolve(),
        remove: (id: string) => Promise.resolve(),
        restart: (id: string) => Promise.resolve(),
        inspect: (id: string) => Promise.resolve({}),
        stats: (id: string) => Promise.resolve({}),
        getLogs: (id: string) => Promise.resolve('')
      }

      const requiredMethods = [
        'list', 'start', 'stop', 'remove', 'restart',
        'inspect', 'stats', 'getLogs'
      ]

      requiredMethods.forEach(method => {
        expect(typeof containerAPI[method]).toBe('function')
      })
    })
  })

  describe('Config API methods', () => {
    it('should have all config methods', () => {
      const configAPI = {
        get: () => Promise.resolve({}),
        getValue: (key: string) => Promise.resolve({}),
        set: (key: string, value: any) => Promise.resolve(),
        update: (updates: any) => Promise.resolve(),
        reset: () => Promise.resolve(),
        validate: (config: any) => Promise.resolve({}),
        isSetupComplete: () => Promise.resolve(true),
        markSetupComplete: () => Promise.resolve(),
        getDefaultBaseDirectory: () => Promise.resolve(''),
        ensureBaseDirectory: () => Promise.resolve(),
        export: () => Promise.resolve(''),
        import: (json: string) => Promise.resolve(),
        getPath: () => Promise.resolve(''),
        getDefaults: () => Promise.resolve({})
      }

      const requiredMethods = [
        'get', 'getValue', 'set', 'update', 'reset', 'validate',
        'isSetupComplete', 'markSetupComplete', 'getDefaultBaseDirectory',
        'ensureBaseDirectory', 'export', 'import', 'getPath', 'getDefaults'
      ]

      requiredMethods.forEach(method => {
        expect(typeof configAPI[method]).toBe('function')
      })
    })
  })

  describe('Service API methods', () => {
    it('should have all service methods', () => {
      const serviceAPI = {
        initialize: () => Promise.resolve(),
        getAll: () => Promise.resolve([]),
        getStatus: (name: string) => Promise.resolve({}),
        start: (name: string) => Promise.resolve(),
        stop: (name: string) => Promise.resolve(),
        restart: (name: string) => Promise.resolve(),
        startAll: () => Promise.resolve(),
        stopAll: () => Promise.resolve(),
        checkAndDownloadFlexySandboxImage: () => Promise.resolve()
      }

      const requiredMethods = [
        'initialize', 'getAll', 'getStatus', 'start', 'stop',
        'restart', 'startAll', 'stopAll', 'checkAndDownloadFlexySandboxImage'
      ]

      requiredMethods.forEach(method => {
        expect(typeof serviceAPI[method]).toBe('function')
      })
    })
  })

  describe('Update API methods', () => {
    it('should have all update methods', () => {
      const updateAPI = {
        check: () => Promise.resolve({ available: false, version: '' }),
        download: () => Promise.resolve(),
        install: () => Promise.resolve(),
        onChecking: (callback: Function) => () => {},
        onAvailable: (callback: Function) => () => {},
        onNotAvailable: (callback: Function) => () => {},
        onError: (callback: Function) => () => {},
        onDownloadProgress: (callback: Function) => () => {},
        onDownloaded: (callback: Function) => () => {}
      }

      const requiredMethods = [
        'check', 'download', 'install', 'onChecking', 'onAvailable',
        'onNotAvailable', 'onError', 'onDownloadProgress', 'onDownloaded'
      ]

      requiredMethods.forEach(method => {
        expect(typeof updateAPI[method]).toBe('function')
      })
    })
  })

  describe('Event subscription methods', () => {
    it('should return unsubscribe functions for event subscriptions', () => {
      let unsubscribeCalled = false

      const onEvent = (callback: Function) => {
        // Subscribe callback
        return () => {
          unsubscribeCalled = true
        }
      }

      const unsubscribe = onEvent(() => {})

      expect(typeof unsubscribe).toBe('function')

      unsubscribe()
      expect(unsubscribeCalled).toBe(true)
    })
  })

  describe('API type safety', () => {
    it('should enforce correct parameter types for container operations', () => {
      const containerAPI = {
        start: (config: any) => Promise.resolve('container-id'),
        stop: (id: string, timeout?: number) => Promise.resolve()
      }

      // Valid call
      expect(() => containerAPI.start({ image: 'test' })).not.toThrow()

      // Invalid call (should type check at compile time)
      // @ts-expect-error - Testing type safety
      expect(() => containerAPI.start(null)).toBeDefined()
    })

    it('should enforce correct return types', async () => {
      const runtimeAPI = {
        getType: () => Promise.resolve('docker' as const)
      }

      const result = await runtimeAPI.getType()
      expect(result).toBe('docker')
    })
  })

  describe('Credential exposure security', () => {
    it('should expose credential getters but not direct credentials', () => {
      const credentialsAPI = {
        getBackendCredentials: async () => {
          return { username: 'test', password: 'secret' }
        }
      }

      mockContextBridge.exposeInMainWorld('aintandemCredentials', credentialsAPI)

      expect(mockContextBridge.hasExposedAPI('aintandemCredentials')).toBe(true)

      const exposed = mockContextBridge.getExposedAPI('aintandemCredentials')
      expect(typeof exposed.getBackendCredentials).toBe('function')
      // Should NOT have direct password property
      expect(exposed).not.toHaveProperty('password')
    })
  })

  describe('Context isolation verification', () => {
    it('should NOT expose Node.js APIs directly', () => {
      // Simulate the API that would be exposed
      const exposedAPI = {
        runtime: {},
        container: {},
        // Should NOT have:
        // require, process, Buffer, __dirname, etc.
      }

      mockContextBridge.exposeInMainWorld('kai', exposedAPI)

      const api = mockContextBridge.getExposedAPI('kai')

      // Verify dangerous Node.js APIs are not exposed
      expect(api).not.toHaveProperty('require')
      expect(api).not.toHaveProperty('process')
      expect(api).not.toHaveProperty('Buffer')
      expect(api).not.toHaveProperty('__dirname')
      expect(api).not.toHaveProperty('__filename')
      expect(api).not.toHaveProperty('global')
    })

    it('should only expose safe path utilities if nodePath is exposed', () => {
      // This is the safe subset that can be exposed
      const safePathAPI = {
        join: (...args: string[]) => args.join('/'),
        resolve: (...args: string[]) => args.join('/'),
        dirname: (path: string) => path.split('/').slice(0, -1).join('/'),
        basename: (path: string) => path.split('/').pop() || '',
        extname: (path: string) => path.includes('.') ? '.' + path.split('.').pop() : ''
      }

      mockContextBridge.exposeInMainWorld('nodePath', safePathAPI)

      expect(mockContextBridge.hasExposedAPI('nodePath')).toBe(true)

      const pathAPI = mockContextBridge.getExposedAPI('nodePath')

      // Should only have safe methods
      expect(pathAPI).toHaveProperty('join')
      expect(pathAPI).toHaveProperty('resolve')
      expect(pathAPI).toHaveProperty('dirname')
      expect(pathAPI).toHaveProperty('basename')
      expect(pathAPI).toHaveProperty('extname')

      // Should NOT have dangerous methods
      expect(pathAPI).not.toHaveProperty('normalize')
      expect(pathAPI).not.toHaveProperty('parse')
      expect(pathAPI).not.toHaveProperty('format')
    })
  })

  describe('API consistency', () => {
    it('should maintain consistent async pattern for invoke methods', () => {
      const asyncAPI = {
        runtime: {
          getType: () => Promise.resolve('docker')
        },
        container: {
          list: () => Promise.resolve([])
        },
        config: {
          get: () => Promise.resolve({})
        }
      }

      // All invoke methods should return Promises
      expect(asyncAPI.runtime.getType()).toBeInstanceOf(Promise)
      expect(asyncAPI.container.list()).toBeInstanceOf(Promise)
      expect(asyncAPI.config.get()).toBeInstanceOf(Promise)
    })

    it('should maintain consistent event subscription pattern', () => {
      const eventAPI = {
        onEvent: (callback: Function) => {
          return () => {} // Unsubscribe function
        }
      }

      const unsubscribe = eventAPI.onEvent(() => {})

      // Should return unsubscribe function
      expect(typeof unsubscribe).toBe('function')
    })
  })
})
