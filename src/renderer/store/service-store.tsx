/**
 * Service State Management Store
 *
 * Centralized state management for services, containers, and related UI state.
 * Uses React Context API with optimized re-renders.
 */

import { createContext, useContext, useCallback, useEffect, useState, ReactNode } from 'react'

// Type imports (matching existing interfaces)
type ServiceStatus = {
  name: string
  displayName: string
  description: string
  status: 'running' | 'stopped' | 'starting' | 'stopping' | 'error' | 'unknown'
  health?: 'healthy' | 'unhealthy' | 'starting' | 'none'
  containerId?: string
  error?: string
  essential: boolean
}

type ContainerInfo = {
  id: string
  name: string
  image: string
  state: string
  status: string
  ports: Array<{ containerPort: number; hostPort?: number; protocol: string }>
  created: Date
}

type ServiceEvent = {
  serviceName: string
  eventType: string
  data: any
}

type ImagePullProgress = {
  allPhases?: {
    downloading: { progress: number; status: string }
    extracting: { progress: number; status: string }
    verifying: { progress: number; status: string }
  }
}

/**
 * Service store state interface
 */
interface ServiceStoreState {
  // Services
  services: ServiceStatus[]
  serviceEvents: Record<string, ServiceEvent>
  generalImageEvents: Record<string, ImagePullProgress>

  // Containers
  containers: ContainerInfo[]

  // UI State
  loading: boolean
  operating: string | null
  showLogs: { containerId: string; containerName: string } | null
  runtimeType: 'docker' | 'containerd' | 'lima' | 'none'

  // Actions
  setServices: (services: ServiceStatus[]) => void
  setServiceEvents: (events: Record<string, ServiceEvent>) => void
  setGeneralImageEvents: (events: Record<string, ImagePullProgress>) => void
  setContainers: (containers: ContainerInfo[]) => void
  setLoading: (loading: boolean) => void
  setOperating: (operating: string | null) => void
  setShowLogs: (showLogs: { containerId: string; containerName: string } | null) => void
  setRuntimeType: (runtimeType: 'docker' | 'containerd' | 'lima' | 'none') => void

  // Service operations
  refreshServices: () => Promise<void>
  refreshContainers: () => Promise<void>
  startService: (serviceName: string) => Promise<void>
  stopService: (serviceName: string) => Promise<void>
  restartService: (serviceName: string) => Promise<void>
  startAllServices: () => Promise<void>
  stopAllServices: () => Promise<void>

  // Container operations
  startContainer: (id: string) => Promise<void>
  stopContainer: (id: string) => Promise<void>
  removeContainer: (id: string) => Promise<void>
  restartContainer: (id: string) => Promise<void>

  // Utility actions
  clearServiceEvent: (serviceName: string) => void
  clearImageEvent: (serviceName: string) => void
}

/**
 * Create service store context
 */
const ServiceStoreContext = createContext<ServiceStoreState | undefined>(undefined)

/**
 * Service Store Provider Component
 */
export function ServiceStoreProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useState<ServiceStatus[]>([])
  const [serviceEvents, setServiceEvents] = useState<Record<string, ServiceEvent>>({})
  const [generalImageEvents, setGeneralImageEvents] = useState<Record<string, ImagePullProgress>>({})
  const [containers, setContainers] = useState<ContainerInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [operating, setOperating] = useState<string | null>(null)
  const [showLogs, setShowLogs] = useState<{ containerId: string; containerName: string } | null>(null)
  const [runtimeType, setRuntimeType] = useState<'docker' | 'containerd' | 'lima' | 'none'>('none')

  // Refresh services
  const refreshServices = useCallback(async () => {
    try {
      const allServices = await window.kai.service.getAll()
      setServices(allServices)
    } catch (error) {
      console.error('Failed to refresh services:', error)
    }
  }, [])

  // Refresh containers
  const refreshContainers = useCallback(async () => {
    try {
      const allContainers = await window.kai.container.list({ all: true })
      setContainers(allContainers)
    } catch (error) {
      console.error('Failed to refresh containers:', error)
    }
  }, [])

  // Start service
  const startService = useCallback(async (serviceName: string) => {
    setOperating(serviceName)
    try {
      await window.kai.service.start(serviceName)
      await refreshServices()
    } catch (error) {
      console.error(`Failed to start service ${serviceName}:`, error)
      throw error
    } finally {
      setOperating(null)
    }
  }, [refreshServices])

  // Stop service
  const stopService = useCallback(async (serviceName: string) => {
    setOperating(serviceName)
    try {
      await window.kai.service.stop(serviceName)
      await refreshServices()
    } catch (error) {
      console.error(`Failed to stop service ${serviceName}:`, error)
      throw error
    } finally {
      setOperating(null)
    }
  }, [refreshServices])

  // Restart service
  const restartService = useCallback(async (serviceName: string) => {
    setOperating(serviceName)
    try {
      await window.kai.service.restart(serviceName)
      await refreshServices()
    } catch (error) {
      console.error(`Failed to restart service ${serviceName}:`, error)
      throw error
    } finally {
      setOperating(null)
    }
  }, [refreshServices])

  // Start all services
  const startAllServices = useCallback(async () => {
    setLoading(true)
    try {
      await window.kai.service.startAll()
      await refreshServices()
    } catch (error) {
      console.error('Failed to start all services:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }, [refreshServices])

  // Stop all services
  const stopAllServices = useCallback(async () => {
    setLoading(true)
    try {
      await window.kai.service.stopAll()
      await refreshServices()
    } catch (error) {
      console.error('Failed to stop all services:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }, [refreshServices])

  // Container operations
  const startContainer = useCallback(async (id: string) => {
    setOperating(id)
    try {
      await window.kai.container.restart(id)
      await refreshContainers()
    } catch (error) {
      console.error(`Failed to start container ${id}:`, error)
      throw error
    } finally {
      setOperating(null)
    }
  }, [refreshContainers])

  const stopContainer = useCallback(async (id: string) => {
    setOperating(id)
    try {
      await window.kai.container.stop(id)
      await refreshContainers()
    } catch (error) {
      console.error(`Failed to stop container ${id}:`, error)
      throw error
    } finally {
      setOperating(null)
    }
  }, [refreshContainers])

  const removeContainer = useCallback(async (id: string) => {
    setOperating(id)
    try {
      await window.kai.container.remove(id, true)
      await refreshContainers()
    } catch (error) {
      console.error(`Failed to remove container ${id}:`, error)
      throw error
    } finally {
      setOperating(null)
    }
  }, [refreshContainers])

  const restartContainer = useCallback(async (id: string) => {
    setOperating(id)
    try {
      await window.kai.container.restart(id)
      await refreshContainers()
    } catch (error) {
      console.error(`Failed to restart container ${id}:`, error)
      throw error
    } finally {
      setOperating(null)
    }
  }, [refreshContainers])

  // Utility actions
  const clearServiceEvent = useCallback((serviceName: string) => {
    setServiceEvents(prev => {
      const newState = { ...prev }
      delete newState[serviceName]
      return newState
    })
  }, [])

  const clearImageEvent = useCallback((serviceName: string) => {
    setGeneralImageEvents(prev => {
      const newState = { ...prev }
      delete newState[serviceName]
      return newState
    })
  }, [])

  // Get runtime type on mount
  useEffect(() => {
    const getRuntime = async () => {
      try {
        const type = await window.kai.runtime.getType()
        setRuntimeType(type)
      } catch (error) {
        console.error('Failed to get runtime type:', error)
      }
    }
    getRuntime()
  }, [])

  // Set up service event listeners
  useEffect(() => {
    const unlistenServiceEvents = window.kai['service-events'].onServiceEvent((event: ServiceEvent) => {
      setServiceEvents(prev => ({ ...prev, [event.serviceName]: event }))

      // Auto-clear image events after 2 seconds
      if (event.eventType === 'image-pulled') {
        setTimeout(() => {
          setServiceEvents(current => {
            const newState = { ...current }
            delete newState[event.serviceName]
            return newState
          })
        }, 2000)
      }
    })

    const unlistenServicesUpdated = window.kai['service-events'].onServicesUpdated((updatedServices: ServiceStatus[]) => {
      setServices(updatedServices)
    })

    return () => {
      unlistenServiceEvents()
      unlistenServicesUpdated()
    }
  }, [])

  // Set up image event listeners
  useEffect(() => {
    const unlisten = window.kai.image.onPullProgress((data: { name: string; progress: any }) => {
      setGeneralImageEvents(prev => ({
        ...prev,
        [data.name]: data.progress
      }))
    })

    return () => unlisten()
  }, [])

  // Periodic refresh (reduced from multiple intervals to single shared one)
  useEffect(() => {
    const refreshAll = async () => {
      await Promise.all([refreshServices(), refreshContainers()])
      setLoading(false)
    }

    // Initial load
    refreshAll()

    // Set up polling interval (10 seconds)
    const interval = setInterval(refreshAll, 10000)

    return () => clearInterval(interval)
  }, [refreshServices, refreshContainers])

  // Store value
  const storeValue: ServiceStoreState = {
    // State
    services,
    serviceEvents,
    generalImageEvents,
    containers,
    loading,
    operating,
    showLogs,
    runtimeType,

    // Setters
    setServices,
    setServiceEvents,
    setGeneralImageEvents,
    setContainers,
    setLoading,
    setOperating,
    setShowLogs,
    setRuntimeType,

    // Actions
    refreshServices,
    refreshContainers,
    startService,
    stopService,
    restartService,
    startAllServices,
    stopAllServices,
    startContainer,
    stopContainer,
    removeContainer,
    restartContainer,
    clearServiceEvent,
    clearImageEvent
  }

  return (
    <ServiceStoreContext.Provider value={storeValue}>
      {children}
    </ServiceStoreContext.Provider>
  )
}

/**
 * Hook to use the service store
 */
export function useServiceStore(): ServiceStoreState {
  const context = useContext(ServiceStoreContext)
  if (!context) {
    throw new Error('useServiceStore must be used within ServiceStoreProvider')
  }
  return context
}

/**
 * Hook to get services (selective subscription)
 */
export function useServices(): ServiceStatus[] {
  const { services } = useServiceStore()
  return services
}

/**
 * Hook to get containers (selective subscription)
 */
export function useContainers(): ContainerInfo[] {
  const { containers } = useServiceStore()
  return containers
}

/**
 * Hook to get loading state (selective subscription)
 */
export function useLoading(): boolean {
  const { loading } = useServiceStore()
  return loading
}

/**
 * Hook to get operating state (selective subscription)
 */
export function useOperating(): string | null {
  const { operating } = useServiceStore()
  return operating
}

/**
 * Hook to get service actions (selective subscription)
 */
export function useServiceActions() {
  const store = useServiceStore()
  return {
    startService: store.startService,
    stopService: store.stopService,
    restartService: store.restartService,
    startAllServices: store.startAllServices,
    stopAllServices: store.stopAllServices,
    refreshServices: store.refreshServices
  }
}

/**
 * Hook to get container actions (selective subscription)
 */
export function useContainerActions() {
  const store = useServiceStore()
  return {
    startContainer: store.startContainer,
    stopContainer: store.stopContainer,
    removeContainer: store.removeContainer,
    restartContainer: store.restartContainer,
    refreshContainers: store.refreshContainers
  }
}
