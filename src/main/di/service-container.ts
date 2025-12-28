/**
 * Simple Dependency Injection Container
 *
 * This container manages service dependencies and provides a centralized
 * way to create and retrieve service instances.
 */

type ServiceFactory<T> = () => T | Promise<T>
type ServiceLifetime = 'singleton' | 'transient'

interface ServiceDescriptor<T> {
  factory: ServiceFactory<T>
  lifetime: ServiceLifetime
  instance?: T
  resolving?: boolean
}

export class ServiceContainer {
  private services = new Map<string, ServiceDescriptor<any>>()
  private aliases = new Map<string, string>()

  /**
   * Register a service with the container
   *
   * @param name - The service name/key
   * @param factory - Factory function to create the service
   * @param lifetime - Service lifetime (singleton or transient)
   */
  register<T>(
    name: string,
    factory: ServiceFactory<T>,
    lifetime: ServiceLifetime = 'singleton'
  ): void {
    this.services.set(name, {
      factory,
      lifetime,
      instance: undefined
    })
  }

  /**
   * Register an alias for a service
   *
   * @param alias - The alias name
   * @param serviceName - The actual service name
   */
  alias(alias: string, serviceName: string): void {
    this.aliases.set(alias, serviceName)
  }

  /**
   * Resolve a service from the container
   *
   * @param name - The service name or alias
   * @returns The service instance
   * @throws Error if the service is not found or if there's a circular dependency
   */
  async resolve<T>(name: string): Promise<T> {
    // Resolve alias
    const serviceName = this.aliases.get(name) || name

    // Check if service exists
    const descriptor = this.services.get(serviceName)
    if (!descriptor) {
      throw new Error(`Service '${serviceName}' is not registered`)
    }

    // Check for circular dependencies
    if (descriptor.resolving) {
      throw new Error(`Circular dependency detected for service '${serviceName}'`)
    }

    // Return singleton instance if available
    if (descriptor.lifetime === 'singleton' && descriptor.instance !== undefined) {
      return descriptor.instance as T
    }

    // Mark as resolving
    descriptor.resolving = true

    try {
      // Create new instance
      const instance = await descriptor.factory()

      // Store singleton instance
      if (descriptor.lifetime === 'singleton') {
        descriptor.instance = instance
      }

      return instance as T
    } finally {
      descriptor.resolving = false
    }
  }

  /**
   * Resolve a service synchronously (only if already instantiated)
   *
   * @param name - The service name or alias
   * @returns The service instance
   * @throws Error if the service is not found or not yet instantiated
   */
  resolveSync<T>(name: string): T {
    // Resolve alias
    const serviceName = this.aliases.get(name) || name

    // Check if service exists
    const descriptor = this.services.get(serviceName)
    if (!descriptor) {
      throw new Error(`Service '${serviceName}' is not registered`)
    }

    // Only return if already instantiated
    if (descriptor.instance === undefined) {
      throw new Error(`Service '${serviceName}' is not yet instantiated. Use resolve() instead.`)
    }

    return descriptor.instance as T
  }

  /**
   * Check if a service is registered
   *
   * @param name - The service name or alias
   * @returns True if the service is registered
   */
  has(name: string): boolean {
    const serviceName = this.aliases.get(name) || name
    return this.services.has(serviceName)
  }

  /**
   * Check if a service is instantiated
   *
   * @param name - The service name or alias
   * @returns True if the service is instantiated
   */
  isInstantiated(name: string): boolean {
    const serviceName = this.aliases.get(name) || name
    const descriptor = this.services.get(serviceName)
    return descriptor?.instance !== undefined
  }

  /**
   * Clear a singleton instance (useful for testing or restarts)
   *
   * @param name - The service name or alias
   */
  clear(name: string): void {
    const serviceName = this.aliases.get(name) || name
    const descriptor = this.services.get(serviceName)
    if (descriptor) {
      descriptor.instance = undefined
    }
  }

  /**
   * Clear all singleton instances
   */
  clearAll(): void {
    for (const descriptor of this.services.values()) {
      descriptor.instance = undefined
    }
  }

  /**
   * Unregister a service
   *
   * @param name - The service name or alias
   */
  unregister(name: string): void {
    const serviceName = this.aliases.get(name) || name
    this.services.delete(serviceName)

    // Remove aliases pointing to this service
    for (const [alias, target] of this.aliases.entries()) {
      if (target === serviceName) {
        this.aliases.delete(alias)
      }
    }
  }

  /**
   * Get all registered service names
   *
   * @returns Array of service names
   */
  getRegisteredServices(): string[] {
    return Array.from(this.services.keys())
  }

  /**
   * Get container statistics (for debugging)
   *
   * @returns Object with container statistics
   */
  getStats(): {
    totalServices: number
    instantiatedServices: number
    singletonServices: number
    transientServices: number
  } {
    let instantiatedServices = 0
    let singletonServices = 0
    let transientServices = 0

    for (const descriptor of this.services.values()) {
      if (descriptor.lifetime === 'singleton') {
        singletonServices++
        if (descriptor.instance !== undefined) {
          instantiatedServices++
        }
      } else {
        transientServices++
      }
    }

    return {
      totalServices: this.services.size,
      instantiatedServices,
      singletonServices,
      transientServices
    }
  }
}

// Global container instance
let globalContainer: ServiceContainer | null = null

/**
 * Get the global service container
 *
 * @returns The global container instance
 */
export function getContainer(): ServiceContainer {
  if (!globalContainer) {
    globalContainer = new ServiceContainer()
  }
  return globalContainer
}

/**
 * Reset the global container (useful for testing)
 */
export function resetContainer(): void {
  if (globalContainer) {
    globalContainer.clearAll()
  }
  globalContainer = null
}

/**
 * Initialize the global container with core services
 *
 * This function registers all core services with the container.
 * It should be called once during app initialization.
 */
export async function initializeContainer(): Promise<void> {
  const container = getContainer()

  // Register config store
  const { getConfigStore } = await import('../config/config-store')
  container.register('configStore', async () => {
    return await getConfigStore()
  }, 'singleton')

  // Register container manager (lazy)
  container.register('containerManager', async () => {
    const { getContainerManager } = await import('../services/container-manager')
    return getContainerManager()
  }, 'singleton')

  // Register service manager factory
  container.register('serviceManagerFactory', async () => {
    const { getServiceManager } = await import('../services/service-manager')
    const containerManager = await container.resolve('containerManager')
    return getServiceManager(containerManager.getRuntime())
  }, 'transient')

  // Register auth bridge
  container.register('authBridge', async () => {
    const { getSecureCredentials, getBackendCredentials } = await import('../auth/auth-bridge')
    return { getSecureCredentials, getBackendCredentials }
  }, 'singleton')

  // Register runtime manager (lazy)
  container.register('runtime', async () => {
    const containerManager = await container.resolve('containerManager')
    return containerManager.getRuntime()
  }, 'transient')

  // Register service manager
  container.register('serviceManager', async () => {
    const containerManager = await container.resolve('containerManager')
    const { getServiceManager } = await import('../services/service-manager')
    return getServiceManager(containerManager.getRuntime())
  }, 'singleton')
}
