/**
 * Circuit Breaker utility
 *
 * Implements the circuit breaker pattern to prevent cascading failures
 * and provide fallback behavior when a service is unavailable.
 */

/**
 * Circuit breaker states
 */
export enum CircuitBreakerState {
  CLOSED = 'closed',       // Normal operation, requests pass through
  OPEN = 'open',           // Circuit is open, requests fail fast
  HALF_OPEN = 'half-open'  // Testing if service has recovered
}

/**
 * Circuit breaker configuration
 */
export interface CircuitBreakerConfig {
  /** Number of failures before opening circuit */
  failureThreshold: number
  /** Time in milliseconds before attempting recovery */
  recoveryTimeout: number
  /** Number of successful calls before closing circuit in half-open state */
  successThreshold: number
  /** Timeout for individual calls in milliseconds */
  callTimeout: number
}

/**
 * Default circuit breaker configuration
 */
export const DEFAULT_CIRCUIT_BREAKER_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 5,
  recoveryTimeout: 60000,    // 1 minute
  successThreshold: 2,
  callTimeout: 30000         // 30 seconds
}

/**
 * Circuit breaker result
 */
export interface CircuitBreakerResult<T> {
  success: boolean
  data?: T
  error?: Error
  state: CircuitBreakerState
}

/**
 * Circuit breaker statistics
 */
export interface CircuitBreakerStats {
  state: CircuitBreakerState
  failureCount: number
  successCount: number
  lastFailureTime?: Date
  lastSuccessTime?: Date
  totalCalls: number
  totalFailures: number
  totalSuccesses: number
}

/**
 * Circuit breaker class
 */
export class CircuitBreaker {
  private state: CircuitBreakerState = CircuitBreakerState.CLOSED
  private failureCount: number = 0
  private successCount: number = 0
  private lastFailureTime: Date | null = null
  private lastSuccessTime: Date | null = null
  private nextAttemptTime: Date | null = null
  private totalCalls: number = 0
  private totalFailures: number = 0
  private totalSuccesses: number = 0

  constructor(
    private readonly name: string,
    private readonly config: CircuitBreakerConfig = DEFAULT_CIRCUIT_BREAKER_CONFIG
  ) {}

  /**
   * Execute a function through the circuit breaker
   *
   * @param fn - The function to execute
   * @returns The result of the function
   * @throws Error if circuit is open or function fails
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    this.totalCalls++

    // Check if circuit is open
    if (this.state === CircuitBreakerState.OPEN) {
      if (this.shouldAttemptReset()) {
        this.setState(CircuitBreakerState.HALF_OPEN)
        console.info(`[CircuitBreaker:${this.name}] Circuit transitioning to HALF_OPEN`)
      } else {
        const error = new Error(`Circuit breaker is OPEN for ${this.name}`)
        this.totalFailures++
        throw error
      }
    }

    // Execute the function with timeout
    try {
      const result = await this.withTimeout(fn)
      this.onSuccess()
      this.totalSuccesses++
      return result
    } catch (error) {
      this.onFailure(error as Error)
      this.totalFailures++
      throw error
    }
  }

  /**
   * Execute a function with a fallback
   *
   * @param fn - The function to execute
   * @param fallback - Fallback function to call on failure
   * @returns The result of the function or fallback
   */
  async executeWithFallback<T>(
    fn: () => Promise<T>,
    fallback: (error: Error) => T | Promise<T>
  ): Promise<T> {
    try {
      return await this.execute(fn)
    } catch (error) {
      console.warn(`[CircuitBreaker:${this.name}] Executing fallback`, error)
      return await fallback(error as Error)
    }
  }

  /**
   * Execute a function and return a result object
   *
   * @param fn - The function to execute
   * @returns Result object with success status
   */
  async executeSafe<T>(fn: () => Promise<T>): Promise<CircuitBreakerResult<T>> {
    try {
      const data = await this.execute(fn)
      return { success: true, data, state: this.state }
    } catch (error) {
      return {
        success: false,
        error: error as Error,
        state: this.state
      }
    }
  }

  /**
   * Reset the circuit breaker to closed state
   */
  reset(): void {
    this.setState(CircuitBreakerState.CLOSED)
    this.failureCount = 0
    this.successCount = 0
    this.lastFailureTime = null
    this.nextAttemptTime = null
    console.info(`[CircuitBreaker:${this.name}] Circuit reset to CLOSED`)
  }

  /**
   * Get circuit breaker statistics
   */
  getStats(): CircuitBreakerStats {
    return {
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      lastFailureTime: this.lastFailureTime || undefined,
      lastSuccessTime: this.lastSuccessTime || undefined,
      totalCalls: this.totalCalls,
      totalFailures: this.totalFailures,
      totalSuccesses: this.totalSuccesses
    }
  }

  /**
   * Get current circuit breaker state
   */
  getState(): CircuitBreakerState {
    return this.state
  }

  /**
   * Check if circuit is open (failing fast)
   */
  isOpen(): boolean {
    return this.state === CircuitBreakerState.OPEN
  }

  /**
   * Handle successful execution
   */
  private onSuccess(): void {
    this.lastSuccessTime = new Date()
    this.failureCount = 0

    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.successCount++

      if (this.successCount >= this.config.successThreshold) {
        this.setState(CircuitBreakerState.CLOSED)
        this.successCount = 0
        console.info(`[CircuitBreaker:${this.name}] Circuit closed after ${this.config.successThreshold} successful calls`)
      }
    } else {
      this.successCount = 0
    }
  }

  /**
   * Handle failed execution
   */
  private onFailure(error: Error): void {
    this.lastFailureTime = new Date()
    this.failureCount++

    console.warn(`[CircuitBreaker:${this.name}] Call failed (${this.failureCount}/${this.config.failureThreshold})`, error.message)

    if (this.failureCount >= this.config.failureThreshold) {
      if (this.state !== CircuitBreakerState.OPEN) {
        this.setState(CircuitBreakerState.OPEN)
        this.nextAttemptTime = new Date(Date.now() + this.config.recoveryTimeout)
        console.error(`[CircuitBreaker:${this.name}] Circuit opened after ${this.failureCount} failures`)
      }
    }
  }

  /**
   * Check if circuit should attempt reset
   */
  private shouldAttemptReset(): boolean {
    return this.nextAttemptTime !== null && Date.now() >= this.nextAttemptTime.getTime()
  }

  /**
   * Set circuit breaker state
   */
  private setState(state: CircuitBreakerState): void {
    const oldState = this.state
    this.state = state

    if (oldState !== state) {
      console.info(`[CircuitBreaker:${this.name}] State changed: ${oldState} -> ${state}`)
    }
  }

  /**
   * Execute function with timeout
   */
  private async withTimeout<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error(`Call timeout after ${this.config.callTimeout}ms`))
      }, this.config.callTimeout)

      fn()
        .then(result => {
          clearTimeout(timeoutId)
          resolve(result)
        })
        .catch(error => {
          clearTimeout(timeoutId)
          reject(error)
        })
    })
  }
}

/**
 * Circuit breaker registry
 */
class CircuitBreakerRegistry {
  private circuitBreakers = new Map<string, CircuitBreaker>()

  /**
   * Get or create a circuit breaker
   */
  get(name: string, config?: CircuitBreakerConfig): CircuitBreaker {
    let breaker = this.circuitBreakers.get(name)

    if (!breaker) {
      breaker = new CircuitBreaker(name, config)
      this.circuitBreakers.set(name, breaker)
      console.info(`[CircuitBreaker] Created new circuit breaker: ${name}`)
    }

    return breaker
  }

  /**
   * Remove a circuit breaker
   */
  remove(name: string): boolean {
    return this.circuitBreakers.delete(name)
  }

  /**
   * Get all circuit breaker names
   */
  names(): string[] {
    return Array.from(this.circuitBreakers.keys())
  }

  /**
   * Get all circuit breaker statistics
   */
  getAllStats(): Map<string, CircuitBreakerStats> {
    const stats = new Map<string, CircuitBreakerStats>()

    for (const [name, breaker] of this.circuitBreakers) {
      stats.set(name, breaker.getStats())
    }

    return stats
  }

  /**
   * Reset all circuit breakers
   */
  resetAll(): void {
    for (const breaker of this.circuitBreakers.values()) {
      breaker.reset()
    }
  }

  /**
   * Get registry statistics
   */
  getRegistryStats(): {
    total: number
    open: number
    halfOpen: number
    closed: number
  } {
    let open = 0
    let halfOpen = 0
    let closed = 0

    for (const breaker of this.circuitBreakers.values()) {
      switch (breaker.getState()) {
        case CircuitBreakerState.OPEN:
          open++
          break
        case CircuitBreakerState.HALF_OPEN:
          halfOpen++
          break
        case CircuitBreakerState.CLOSED:
          closed++
          break
      }
    }

    return {
      total: this.circuitBreakers.size,
      open,
      halfOpen,
      closed
    }
  }
}

// Global registry instance
const globalRegistry = new CircuitBreakerRegistry()

/**
 * Get the global circuit breaker registry
 */
export function getCircuitBreakerRegistry(): CircuitBreakerRegistry {
  return globalRegistry
}

/**
 * Get or create a circuit breaker from the global registry
 */
export function getCircuitBreaker(name: string, config?: CircuitBreakerConfig): CircuitBreaker {
  return globalRegistry.get(name, config)
}

/**
 * Execute a function through a named circuit breaker
 */
export async function executeWithCircuitBreaker<T>(
  name: string,
  fn: () => Promise<T>,
  config?: CircuitBreakerConfig
): Promise<T> {
  const breaker = getCircuitBreaker(name, config)
  return breaker.execute(fn)
}

/**
 * Execute a function with circuit breaker and fallback
 */
export async function executeWithCircuitBreakerAndFallback<T>(
  name: string,
  fn: () => Promise<T>,
  fallback: (error: Error) => T | Promise<T>,
  config?: CircuitBreakerConfig
): Promise<T> {
  const breaker = getCircuitBreaker(name, config)
  return breaker.executeWithFallback(fn, fallback)
}
