/**
 * Async locking utilities
 *
 * This module provides utilities for managing asynchronous operations
 * that should not run concurrently.
 */

/**
 * AsyncLock ensures that only one operation with a given key runs at a time.
 * Concurrent calls to execute() will wait for the existing operation to complete.
 */
export class AsyncLock {
  private locks = new Map<string, Promise<any>>()

  /**
   * Execute a function with a lock, ensuring only one execution per key at a time.
   * If a lock is already held for the key, the promise from the existing execution
   * will be returned.
   *
   * @param key - The lock key
   * @param fn - The async function to execute
   * @returns The result of the function execution
   */
  async execute<T>(key: string, fn: () => Promise<T>): Promise<T> {
    // Check if there's already an operation in progress for this key
    const existingLock = this.locks.get(key)
    if (existingLock) {
      console.debug(`[AsyncLock] Waiting for existing lock: ${key}`)
      return existingLock as Promise<T>
    }

    // Create a new lock for this operation
    const lockPromise = (async () => {
      try {
        return await fn()
      } finally {
        // Always release the lock when done
        this.locks.delete(key)
        console.debug(`[AsyncLock] Released lock: ${key}`)
      }
    })()

    // Store the lock promise
    this.locks.set(key, lockPromise)

    return lockPromise
  }

  /**
   * Check if a lock is currently held for a key
   *
   * @param key - The lock key
   * @returns True if a lock is held
   */
  isLocked(key: string): boolean {
    return this.locks.has(key)
  }

  /**
   * Release a lock manually (use with caution)
   *
   * @param key - The lock key to release
   */
  release(key: string): void {
    this.locks.delete(key)
    console.debug(`[AsyncLock] Manually released lock: ${key}`)
  }

  /**
   * Release all locks (useful for cleanup/testing)
   */
  releaseAll(): void {
    this.locks.clear()
    console.debug('[AsyncLock] Released all locks')
  }

  /**
   * Get the number of active locks
   *
   * @returns The number of active locks
   */
  getActiveLockCount(): number {
    return this.locks.size
  }

  /**
   * Get all active lock keys
   *
   * @returns Array of active lock keys
   */
  getActiveLocks(): string[] {
    return Array.from(this.locks.keys())
  }
}

/**
 * Mutex ensures exclusive access to a resource.
 * Unlike AsyncLock, Mutex blocks (waits) for the lock to be released.
 */
export class Mutex {
  private locked = false
  private queue: Array<() => void> = []

  /**
   * Acquire the lock
   *
   * @returns A function that must be called to release the lock
   */
  async acquire(): Promise<() => void> {
    return new Promise((resolve) => {
      if (!this.locked) {
        this.locked = true
        resolve(() => this.release())
      } else {
        this.queue.push(() => {
          this.locked = true
          resolve(() => this.release())
        })
      }
    })
  }

  /**
   * Release the lock
   */
  private release(): void {
    if (this.queue.length > 0) {
      const next = this.queue.shift()!
      next()
    } else {
      this.locked = false
    }
  }

  /**
   * Execute a function while holding the lock
   *
   * @param fn - The async function to execute
   * @returns The result of the function execution
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    const release = await this.acquire()
    try {
      return await fn()
    } finally {
      release()
    }
  }

  /**
   * Check if the mutex is currently locked
   *
   * @returns True if locked
   */
  isLocked(): boolean {
    return this.locked
  }

  /**
   * Get the number of operations waiting for the lock
   *
   * @returns The queue size
   */
  getQueueSize(): number {
    return this.queue.length
  }
}

/**
 * Semaphore limits the number of concurrent operations
 */
export class Semaphore {
  private permits: number
  private queue: Array<() => void> = []

  constructor(permits: number) {
    if (permits <= 0) {
      throw new Error('Semaphore permits must be greater than 0')
    }
    this.permits = permits
  }

  /**
   * Acquire a permit
   *
   * @returns A function that must be called to release the permit
   */
  async acquire(): Promise<() => void> {
    return new Promise((resolve) => {
      if (this.permits > 0) {
        this.permits--
        resolve(() => this.release())
      } else {
        this.queue.push(() => {
          this.permits--
          resolve(() => this.release())
        })
      }
    })
  }

  /**
   * Release a permit
   */
  private release(): void {
    if (this.queue.length > 0) {
      const next = this.queue.shift()!
      next()
    } else {
      this.permits++
    }
  }

  /**
   * Execute a function with a permit
   *
   * @param fn - The async function to execute
   * @returns The result of the function execution
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    const release = await this.acquire()
    try {
      return await fn()
    } finally {
      release()
    }
  }

  /**
   * Get the number of available permits
   *
   * @returns The number of available permits
   */
  getAvailablePermits(): number {
    return this.permits
  }

  /**
   * Get the number of operations waiting for a permit
   *
   * @returns The queue size
   */
  getQueueSize(): number {
    return this.queue.length
  }
}

/**
 * Debounce ensures a function is only called once within a delay period
 */
export class Debounce {
  private timers = new Map<string, NodeJS.Timeout>()

  /**
   * Execute a function with debouncing
   *
   * @param key - The debounce key
   * @param fn - The function to execute
   * @param delay - The debounce delay in milliseconds
   */
  execute(key: string, fn: () => void, delay: number): void {
    // Clear existing timer for this key
    const existingTimer = this.timers.get(key)
    if (existingTimer) {
      clearTimeout(existingTimer)
    }

    // Set new timer
    const timer = setTimeout(() => {
      fn()
      this.timers.delete(key)
    }, delay)

    this.timers.set(key, timer)
  }

  /**
   * Cancel a pending debounced execution
   *
   * @param key - The debounce key
   */
  cancel(key: string): void {
    const timer = this.timers.get(key)
    if (timer) {
      clearTimeout(timer)
      this.timers.delete(key)
    }
  }

  /**
   * Clear all pending debounced executions
   */
  clearAll(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer)
    }
    this.timers.clear()
  }

  /**
   * Get the number of pending debounced executions
   *
   * @returns The number of pending executions
   */
  getPendingCount(): number {
    return this.timers.size
  }
}
