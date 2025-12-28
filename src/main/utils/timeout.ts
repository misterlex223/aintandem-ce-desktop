/**
 * Timeout utilities for async operations
 *
 * This module provides utilities for adding timeout functionality
 * to asynchronous operations to prevent hanging.
 */

/**
 * Timeout error class
 */
export class TimeoutError extends Error {
  constructor(message: string, public readonly timeout: number) {
    super(message)
    this.name = 'TimeoutError'
  }
}

/**
 * Default timeout values in milliseconds
 */
export const DEFAULT_TIMEOUTS = {
  CONTAINER_START: 60000,      // 1 minute
  CONTAINER_STOP: 30000,       // 30 seconds
  IMAGE_PULL: 600000,          // 10 minutes
  NETWORK_CREATE: 30000,       // 30 seconds
  VOLUME_CREATE: 30000,        // 30 seconds
  HEALTH_CHECK: 60000,         // 1 minute
  COMMAND_EXECUTION: 30000,    // 30 seconds
  API_REQUEST: 10000           // 10 seconds
}

/**
 * Execute a function with a timeout
 *
 * @param fn - The async function to execute
 * @param timeoutMs - Timeout in milliseconds
 * @param errorMessage - Custom error message
 * @returns The result of the function
 * @throws TimeoutError if the operation times out
 */
export async function withTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  errorMessage?: string
): Promise<T> {
  return Promise.race([
    fn(),
    new Promise<T>((_, reject) =>
      setTimeout(
        () =>
          reject(
            new TimeoutError(
              errorMessage || `Operation timed out after ${timeoutMs}ms`,
              timeoutMs
            )
          ),
        timeoutMs
      )
    )
  ])
}

/**
 * Execute a function with a timeout and default error message
 *
 * @param fn - The async function to execute
 * @param timeoutMs - Timeout in milliseconds
 * @param operationName - Name of the operation for error message
 * @returns The result of the function
 */
export async function withNamedTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  operationName: string
): Promise<T> {
  return withTimeout(fn, timeoutMs, `${operationName} timed out after ${timeoutMs}ms`)
}

/**
 * Create a timeout wrapper for a specific timeout duration
 *
 * @param timeoutMs - Timeout in milliseconds
 * @returns A function that wraps other functions with timeout
 */
export function createTimeoutWrapper(timeoutMs: number) {
  return <T>(fn: () => Promise<T>, operationName?: string): Promise<T> => {
    return withTimeout(
      fn,
      timeoutMs,
      operationName ? `${operationName} timed out after ${timeoutMs}ms` : undefined
    )
  }
}

/**
 * Execute a function with retries
 *
 * @param fn - The async function to execute
 * @param maxRetries - Maximum number of retries
 * @param delayMs - Delay between retries in milliseconds
 * @param operationName - Name of the operation for logging
 * @returns The result of the function
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000,
  operationName?: string
): Promise<T> {
  let lastError: Error | undefined

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      const name = operationName || 'Operation'

      if (attempt < maxRetries) {
        console.warn(`${name} failed (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delayMs}ms...`, error)
        await new Promise(resolve => setTimeout(resolve, delayMs))
      } else {
        console.error(`${name} failed after ${maxRetries + 1} attempts`, error)
      }
    }
  }

  throw lastError || new Error(`${operationName || 'Operation'} failed`)
}

/**
 * Execute a function with timeout and retries
 *
 * @param fn - The async function to execute
 * @param timeoutMs - Timeout per attempt in milliseconds
 * @param maxRetries - Maximum number of retries
 * @param delayMs - Delay between retries in milliseconds
 * @param operationName - Name of the operation
 * @returns The result of the function
 */
export async function withTimeoutAndRetry<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  maxRetries: number = 3,
  delayMs: number = 1000,
  operationName?: string
): Promise<T> {
  return withRetry(
    () => withTimeout(fn, timeoutMs, operationName),
    maxRetries,
    delayMs,
    operationName
  )
}

/**
 * Create a debounced function
 *
 * @param fn - The function to debounce
 * @param delayMs - Delay in milliseconds
 * @returns Debounced function
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delayMs: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | undefined

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }

    timeoutId = setTimeout(() => {
      fn(...args)
    }, delayMs)
  }
}

/**
 * Create a throttled function
 *
 * @param fn - The function to throttle
 * @param intervalMs - Minimum interval between calls in milliseconds
 * @returns Throttled function
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  intervalMs: number
): (...args: Parameters<T>) => void {
  let lastCallTime = 0
  let timeoutId: NodeJS.Timeout | undefined

  return (...args: Parameters<T>) => {
    const now = Date.now()
    const timeSinceLastCall = now - lastCallTime

    if (timeSinceLastCall >= intervalMs) {
      lastCallTime = now
      fn(...args)
    } else {
      if (timeoutId) {
        clearTimeout(timeoutId)
      }

      timeoutId = setTimeout(() => {
        lastCallTime = Date.now()
        fn(...args)
      }, intervalMs - timeSinceLastCall)
    }
  }
}

/**
 * Execute multiple functions concurrently with a timeout
 *
 * @param functions - Array of functions to execute
 * @param timeoutMs - Timeout for all operations combined
 * @returns Array of results
 */
export async function allWithTimeout<T>(
  functions: Array<() => Promise<T>>,
  timeoutMs: number
): Promise<T[]> {
  return withTimeout(
    () => Promise.all(functions.map(fn => fn())),
    timeoutMs,
    'One or more operations timed out'
  )
}

/**
 * Execute functions with race condition (first to complete wins)
 *
 * @param functions - Array of functions to execute
 * @returns The result of the first function to complete
 */
export async function race<T>(
  functions: Array<() => Promise<T>>
): Promise<T> {
  return Promise.race(functions.map(fn => fn()))
}

/**
 * Execute functions with race condition and timeout
 *
 * @param functions - Array of functions to execute
 * @param timeoutMs - Timeout in milliseconds
 * @returns The result of the first function to complete
 */
export async function raceWithTimeout<T>(
  functions: Array<() => Promise<T>>,
  timeoutMs: number
): Promise<T> {
  return withTimeout(
    () => Promise.race(functions.map(fn => fn())),
    timeoutMs,
    'All operations timed out'
  )
}

/**
 * Measure execution time of an async function
 *
 * @param fn - The function to measure
 * @param operationName - Name of the operation
 * @returns The result of the function along with execution time
 */
export async function measureTime<T>(
  fn: () => Promise<T>,
  operationName?: string
): Promise<{ result: T; durationMs: number }> {
  const startTime = Date.now()
  try {
    const result = await fn()
    const durationMs = Date.now() - startTime

    if (operationName) {
      console.debug(`${operationName} completed in ${durationMs}ms`)
    }

    return { result, durationMs }
  } catch (error) {
    const durationMs = Date.now() - startTime
    console.error(`${operationName || 'Operation'} failed after ${durationMs}ms`, error)
    throw error
  }
}

/**
 * Create a progress reporter for long-running operations
 *
 * @param onProgress - Callback for progress updates
 * @param operationName - Name of the operation
 * @returns Progress reporter object
 */
export function createProgressReporter(
  onProgress: (message: string, percent: number) => void,
  operationName: string = 'Operation'
) {
  let lastPercent = -1

  return {
    report: (message: string, percent: number) => {
      // Only report if percent changed
      if (percent !== lastPercent) {
        lastPercent = percent
        onProgress(`${operationName}: ${message}`, percent)
      }
    },
    complete: (message: string = 'Complete') => {
      onProgress(`${operationName}: ${message}`, 100)
    }
  }
}
