/**
 * Custom hooks for data polling
 *
 * Provides efficient polling utilities with proper cleanup
 * to prevent memory leaks.
 */

import { useEffect, useRef, useCallback, useState, DependencyList } from 'react'

/**
 * Polling hook options
 */
export interface UsePollingOptions {
  /** Polling interval in milliseconds */
  interval: number
  /** Whether to start polling immediately */
  immediate?: boolean
  /** Whether to poll when window is not focused */
  pollWhenInactive?: boolean
  /** Callback on error */
  onError?: (error: Error) => void
}

/**
 * Result from usePolling hook
 */
export interface UsePollingResult {
  /** Whether currently polling */
  isPolling: boolean
  /** Manually trigger a poll */
  poll: () => Promise<void>
  /** Stop polling */
  stop: () => void
  /** Start polling */
  start: () => void
}

/**
 * Hook for polling data at a regular interval
 *
 * @param pollingFn - Function to call on each interval
 * @param options - Polling options
 * @returns Polling control object
 */
export function usePolling<T>(
  pollingFn: () => Promise<T>,
  options: UsePollingOptions
): UsePollingResult {
  const { interval, immediate = true, pollWhenInactive = false, onError } = options

  const [isPolling, setIsPolling] = useState(immediate)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const isMountedRef = useRef(true)

  // Memoized poll function
  const poll = useCallback(async () => {
    if (!isMountedRef.current) return

    try {
      await pollingFn()
    } catch (error) {
      if (isMountedRef.current) {
        onError?.(error as Error)
      }
    }
  }, [pollingFn, onError])

  // Start polling
  const start = useCallback(() => {
    setIsPolling(true)

    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }

    // Set up new interval
    intervalRef.current = setInterval(() => {
      // Check if window is focused
      if (!pollWhenInactive && document.hidden) {
        return
      }

      poll()
    }, interval)

    // Poll immediately
    if (immediate) {
      poll()
    }
  }, [interval, immediate, poll, pollWhenInactive])

  // Stop polling
  const stop = useCallback(() => {
    setIsPolling(false)

    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  // Set up polling on mount
  useEffect(() => {
    if (isPolling) {
      start()
    }

    // Cleanup on unmount
    return () => {
      isMountedRef.current = false
      stop()
    }
  }, [isPolling, start, stop])

  return {
    isPolling,
    poll,
    stop,
    start
  }
}

/**
 * Hook for polling data with state management
 *
 * @param pollingFn - Function to call on each interval
 * @param options - Polling options
 * @returns Object with data, loading state, and polling controls
 */
export function usePollingData<T>(
  pollingFn: () => Promise<T>,
  options: UsePollingOptions
) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  // Create polling function that manages state
  const pollingFnWithState = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await pollingFn()
      if (isMountedRef.current) {
        setData(result)
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(err as Error)
        options.onError?.(err as Error)
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false)
      }
    }
  }, [pollingFn, options])

  const isMountedRef = useRef(true)

  // Use polling hook
  const pollingControls = usePolling(pollingFnWithState, {
    ...options,
    immediate: options.immediate
  })

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isMountedRef.current = false
    }
  }, [])

  return {
    data,
    loading,
    error,
    ...pollingControls
  }
}

/**
 * Hook for polling with automatic retry on failure
 *
 * @param pollingFn - Function to call on each interval
 * @param options - Polling options
 * @param maxRetries - Maximum number of retries before giving up
 * @returns Object with data, retry state, and polling controls
 */
export function usePollingWithRetry<T>(
  pollingFn: () => Promise<T>,
  options: UsePollingOptions,
  maxRetries: number = 3
) {
  const [retryCount, setRetryCount] = useState(0)
  const [isRetrying, setIsRetrying] = useState(false)

  // Create polling function with retry logic
  const pollingFnWithRetry = useCallback(async () => {
    let lastError: Error | null = null

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await pollingFn()
        setRetryCount(0)
        setIsRetrying(false)
        return result
      } catch (error) {
        lastError = error as Error
        if (attempt < maxRetries) {
          console.warn(`Polling attempt ${attempt + 1} failed, retrying...`, error)
          setRetryCount(attempt + 1)
          setIsRetrying(true)
          // Wait before retrying (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000))
        }
      }
    }

    // All retries failed
    throw lastError
  }, [pollingFn, maxRetries])

  // Use polling data hook
  const result = usePollingData(pollingFnWithRetry, options)

  return {
    ...result,
    retryCount,
    isRetrying
  }
}

/**
 * Hook for polling multiple data sources in parallel
 *
 * @param pollingFns - Object with named polling functions
 * @param options - Polling options
 * @returns Object with results indexed by name
 */
export function useMultiplePolling<T extends Record<string, () => Promise<any>>>(
  pollingFns: T,
  options: UsePollingOptions
) {
  const [results, setResults] = useState<Record<keyof T, any>>({} as Record<keyof T, any>)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<keyof T, Error | null>>({} as Record<keyof T, Error | null>)

  const pollAll = useCallback(async () => {
    setLoading(true)
    const newResults: Partial<Record<keyof T, any>> = {}
    const newErrors: Partial<Record<keyof T, Error | null>> = {}

    await Promise.all(
      Object.entries(pollingFns).map(async ([key, fn]) => {
        try {
          newResults[key as keyof T] = await fn()
          newErrors[key as keyof T] = null
        } catch (error) {
          newErrors[key as keyof T] = error as Error
          options.onError?.(error as Error)
        }
      })
    )

    setResults(prev => ({ ...prev, ...newResults }))
    setErrors(prev => ({ ...prev, ...newErrors }))
    setLoading(false)
  }, [pollingFns, options])

  // Set up polling
  useEffect(() => {
    if (options.immediate !== false) {
      pollAll()
    }

    const interval = setInterval(() => {
      // Check if window is focused
      if (!options.pollWhenInactive && document.hidden) {
        return
      }

      pollAll()
    }, options.interval)

    return () => clearInterval(interval)
  }, [pollAll, options.interval, options.pollWhenInactive, options.immediate])

  return {
    results,
    loading,
    errors,
    poll: pollAll
  }
}

/**
 * Debounced polling hook
 *
 * @param pollingFn - Function to call on each interval
 * @param options - Polling options
 * @param debounceMs - Debounce delay in milliseconds
 * @returns Polling control object
 */
export function useDebouncedPolling<T>(
  pollingFn: () => Promise<T>,
  options: UsePollingOptions,
  debounceMs: number = 500
): UsePollingResult {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const [isPolling, setIsPolling] = useState(options.immediate !== false)

  const poll = useCallback(async () => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Set new timeout
    timeoutRef.current = setTimeout(async () => {
      try {
        await pollingFn()
      } catch (error) {
        options.onError?.(error as Error)
      }
    }, debounceMs)
  }, [pollingFn, debounceMs, options])

  // Set up polling
  useEffect(() => {
    if (!isPolling) return

    const interval = setInterval(() => {
      if (!options.pollWhenInactive && document.hidden) {
        return
      }

      poll()
    }, options.interval)

    return () => {
      clearInterval(interval)
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [isPolling, poll, options.interval, options.pollWhenInactive])

  return {
    isPolling,
    poll,
    stop: () => setIsPolling(false),
    start: () => setIsPolling(true)
  }
}
