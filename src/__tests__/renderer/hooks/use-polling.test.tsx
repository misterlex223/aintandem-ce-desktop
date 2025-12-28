/**
 * Unit tests for usePolling hook
 * Tests polling behavior, cleanup, error handling, and retry logic
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor, cleanup } from '@testing-library/react'
import {
  usePolling,
  usePollingData,
  usePollingWithRetry,
  useMultiplePolling,
  useDebouncedPolling
} from '@renderer/hooks/usePolling'

// Helper to create a mock polling function
const createMockPollingFn = <T,>(data: T, delay: number = 0, shouldFail: boolean = false) => {
  return vi.fn(async (): Promise<T> => {
    await new Promise(resolve => setTimeout(resolve, delay))
    if (shouldFail) {
      throw new Error('Polling failed')
    }
    return data
  })
}

describe('usePolling', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  describe('basic polling', () => {
    it('should start polling immediately by default', async () => {
      const pollingFn = createMockPollingFn('data')
      const onError = vi.fn()

      const { result } = renderHook(() =>
        usePolling(pollingFn, { interval: 1000, onError })
      )

      expect(result.current.isPolling).toBe(true)
      expect(pollingFn).toHaveBeenCalledTimes(1)
    })

    it('should not start polling when immediate is false', () => {
      const pollingFn = createMockPollingFn('data')

      const { result } = renderHook(() =>
        usePolling(pollingFn, { interval: 1000, immediate: false })
      )

      expect(result.current.isPolling).toBe(false)
      expect(pollingFn).not.toHaveBeenCalled()
    })

    it('should poll at specified interval', async () => {
      const pollingFn = createMockPollingFn('data')

      renderHook(() => usePolling(pollingFn, { interval: 1000 }))

      expect(pollingFn).toHaveBeenCalledTimes(1)

      // Fast forward time
      vi.advanceTimersByTime(1000)

      await waitFor(() => {
        expect(pollingFn).toHaveBeenCalledTimes(2)
      })

      vi.advanceTimersByTime(1000)

      await waitFor(() => {
        expect(pollingFn).toHaveBeenCalledTimes(3)
      })
    })

    it('should stop polling when stop is called', async () => {
      const pollingFn = createMockPollingFn('data')

      const { result } = renderHook(() =>
        usePolling(pollingFn, { interval: 1000 })
      )

      expect(result.current.isPolling).toBe(true)

      result.current.stop()

      expect(result.current.isPolling).toBe(false)

      const countBeforeStop = pollingFn.mock.calls.length
      vi.advanceTimersByTime(2000)

      await waitFor(() => {
        expect(pollingFn).toHaveBeenCalledTimes(countBeforeStop)
      })
    })

    it('should start polling when start is called', () => {
      const pollingFn = createMockPollingFn('data')

      const { result } = renderHook(() =>
        usePolling(pollingFn, { interval: 1000, immediate: false })
      )

      expect(result.current.isPolling).toBe(false)

      result.current.start()

      expect(result.current.isPolling).toBe(true)
    })

    it('should call poll manually', async () => {
      const pollingFn = createMockPollingFn('data')

      const { result } = renderHook(() =>
        usePolling(pollingFn, { interval: 1000, immediate: false })
      )

      await result.current.poll()

      expect(pollingFn).toHaveBeenCalledTimes(1)
    })
  })

  describe('error handling', () => {
    it('should call onError callback when polling fails', async () => {
      const pollingFn = createMockPollingFn('data', 0, true)
      const onError = vi.fn()

      renderHook(() => usePolling(pollingFn, { interval: 1000, onError }))

      await waitFor(() => {
        expect(onError).toHaveBeenCalledWith(expect.any(Error))
        expect(onError).toHaveBeenCalledTimes(1)
      })
    })

    it('should continue polling after error', async () => {
      let callCount = 0
      const pollingFn = vi.fn(async () => {
        callCount++
        if (callCount === 1) {
          throw new Error('First call fails')
        }
        return 'success'
      })
      const onError = vi.fn()

      renderHook(() => usePolling(pollingFn, { interval: 100, onError }))

      await waitFor(() => {
        expect(onError).toHaveBeenCalledTimes(1)
      })

      // Wait for second poll
      vi.advanceTimersByTime(100)

      await waitFor(() => {
        expect(pollingFn).toHaveBeenCalledTimes(2)
      })
    })
  })

  describe('cleanup', () => {
    it('should cleanup interval on unmount', async () => {
      const pollingFn = createMockPollingFn('data')

      const { unmount } = renderHook(() =>
        usePolling(pollingFn, { interval: 1000 })
      )

      const callCount = pollingFn.mock.calls.length

      unmount()

      vi.advanceTimersByTime(5000)

      // Should not have been called again after unmount
      await waitFor(() => {
        expect(pollingFn).toHaveBeenCalledTimes(callCount)
      })
    })
  })

  describe('poll when inactive', () => {
    it('should not poll when window is hidden', async () => {
      const pollingFn = createMockPollingFn('data')

      renderHook(() => usePolling(pollingFn, {
        interval: 1000,
        pollWhenInactive: false
      }))

      expect(pollingFn).toHaveBeenCalledTimes(1)

      // Simulate window being hidden
      Object.defineProperty(document, 'hidden', {
        writable: true,
        value: true
      })

      vi.advanceTimersByTime(1000)

      // Should not have been called again
      expect(pollingFn).toHaveBeenCalledTimes(1)

      // Simulate window becoming visible
      Object.defineProperty(document, 'hidden', {
        writable: true,
        value: false
      })

      vi.advanceTimersByTime(1000)

      await waitFor(() => {
        expect(pollingFn).toHaveBeenCalledTimes(2)
      })
    })

    it('should poll when window is hidden if pollWhenInactive is true', async () => {
      const pollingFn = createMockPollingFn('data')

      renderHook(() => usePolling(pollingFn, {
        interval: 1000,
        pollWhenInactive: true
      }))

      expect(pollingFn).toHaveBeenCalledTimes(1)

      // Simulate window being hidden
      Object.defineProperty(document, 'hidden', {
        writable: true,
        value: true
      })

      vi.advanceTimersByTime(1000)

      await waitFor(() => {
        expect(pollingFn).toHaveBeenCalledTimes(2)
      })
    })
  })
})

describe('usePollingData', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('should manage data state', async () => {
    const pollingFn = createMockPollingFn('test-data', 50)

    const { result } = renderHook(() =>
      usePollingData(pollingFn, { interval: 1000 })
    )

    // Initially loading
    expect(result.current.loading).toBe(true)
    expect(result.current.data).toBe(null)

    // Wait for data to load
    await waitFor(() => {
      expect(result.current.data).toBe('test-data')
      expect(result.current.loading).toBe(false)
    })
  })

  it('should manage error state', async () => {
    const pollingFn = createMockPollingFn('data', 0, true)
    const onError = vi.fn()

    const { result } = renderHook(() =>
      usePollingData(pollingFn, { interval: 1000, onError })
    )

    await waitFor(() => {
      expect(result.current.error).toBeInstanceOf(Error)
      expect(result.current.loading).toBe(false)
    })

    expect(onError).toHaveBeenCalled()
  })

  it('should update data on each poll', { timeout: 10000 }, async () => {
    vi.useRealTimers()
    let dataValue = 1
    const pollingFn = vi.fn(async () => {
      await new Promise(resolve => setTimeout(resolve, 10))
      return dataValue++
    })

    const { result } = renderHook(() =>
      usePollingData(pollingFn, { interval: 100 })
    )

    await waitFor(() => {
      expect(result.current.data).toBe(1)
    }, { timeout: 5000 })

    await new Promise(resolve => setTimeout(resolve, 150))

    await waitFor(() => {
      expect(result.current.data).toBe(2)
    }, { timeout: 5000 })
  })
})

describe('usePollingWithRetry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('should retry on failure', async () => {
    let attempts = 0
    const pollingFn = vi.fn(async () => {
      attempts++
      if (attempts < 3) {
        throw new Error('Failed')
      }
      return 'success'
    })

    const { result } = renderHook(() =>
      usePollingWithRetry(pollingFn, { interval: 1000 }, 3)
    )

    await waitFor(() => {
      expect(result.current.data).toBe('success')
    })

    expect(pollingFn).toHaveBeenCalledTimes(3)
    expect(result.current.retryCount).toBe(0)
  })

  it('should give up after max retries', async () => {
    const pollingFn = vi.fn(async () => {
      throw new Error('Always fails')
    })

    const onError = vi.fn()

    const { result } = renderHook(() =>
      usePollingWithRetry(pollingFn, { interval: 1000, onError }, 3)
    )

    await waitFor(() => {
      expect(result.current.error).toBeInstanceOf(Error)
    })

    expect(pollingFn).toHaveBeenCalledTimes(4) // Initial + 3 retries
    expect(result.current.retryCount).toBe(3)
    expect(onError).toHaveBeenCalled()
  })

  it('should use exponential backoff', { timeout: 10000 }, async () => {
    vi.useRealTimers()
    const pollingFn = vi.fn(async () => {
      throw new Error('Failed')
    })

    const startTime = Date.now()

    renderHook(() =>
      usePollingWithRetry(pollingFn, { interval: 10000 }, 2)
    )

    await waitFor(() => {
      expect(pollingFn).toHaveBeenCalledTimes(3) // Initial + 2 retries
    }, { timeout: 10000 })

    const elapsed = Date.now() - startTime
    // Should be at least 1s (2^0 * 1000) + 2s (2^1 * 1000) = 3s of backoff
    expect(elapsed).toBeGreaterThan(2500)
  })
})

describe('useMultiplePolling', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('should poll multiple sources', async () => {
    const pollingFns = {
      source1: createMockPollingFn('data1', 10),
      source2: createMockPollingFn('data2', 10),
      source3: createMockPollingFn('data3', 10)
    }

    const { result } = renderHook(() =>
      useMultiplePolling(pollingFns, { interval: 1000 })
    )

    await waitFor(() => {
      expect(result.current.results.source1).toBe('data1')
      expect(result.current.results.source2).toBe('data2')
      expect(result.current.results.source3).toBe('data3')
    })
  })

  it('should handle partial failures', { timeout: 10000 }, async () => {
    vi.useRealTimers()
    const pollingFns = {
      source1: createMockPollingFn('data1', 10),
      source2: createMockPollingFn('data2', 0, true),
      source3: createMockPollingFn('data3', 10)
    }

    const onError = vi.fn()

    const { result } = renderHook(() =>
      useMultiplePolling(pollingFns, { interval: 1000, onError })
    )

    await waitFor(() => {
      expect(result.current.results.source1).toBe('data1')
      expect(result.current.results.source3).toBe('data3')
      expect(result.current.errors.source2).toBeInstanceOf(Error)
    }, { timeout: 5000 })

    expect(onError).toHaveBeenCalled()
  })

  it('should poll all sources in parallel', { timeout: 10000 }, async () => {
    vi.useRealTimers()
    let resolveOrder: string[] = []
    const pollingFns = {
      slow: vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 50))
        resolveOrder.push('slow')
        return 'slow-data'
      }),
      fast: vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 10))
        resolveOrder.push('fast')
        return 'fast-data'
      })
    }

    renderHook(() =>
      useMultiplePolling(pollingFns, { interval: 10000 })
    )

    await waitFor(() => {
      expect(resolveOrder).toHaveLength(2)
    }, { timeout: 5000 })

    // Both should have completed
    expect(resolveOrder).toContain('fast')
    expect(resolveOrder).toContain('slow')
  })
})

describe('useDebouncedPolling', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('should debounce poll calls', { timeout: 5000 }, async () => {
    vi.useRealTimers()
    const pollingFn = vi.fn(async () => 'data')

    const { result } = renderHook(() =>
      useDebouncedPolling(pollingFn, { interval: 100 }, 200)
    )

    // Trigger multiple polls quickly
    result.current.poll()
    result.current.poll()
    result.current.poll()

    // Should not call immediately
    expect(pollingFn).not.toHaveBeenCalled()

    // Wait for debounce delay
    await new Promise(resolve => setTimeout(resolve, 300))

    await waitFor(() => {
      expect(pollingFn).toHaveBeenCalledTimes(1)
    })
  })

  it('should execute polling after debounce delay', { timeout: 5000 }, async () => {
    vi.useRealTimers()
    const pollingFn = vi.fn(async () => 'data')

    const { result } = renderHook(() =>
      useDebouncedPolling(pollingFn, { interval: 1000 }, 200)
    )

    result.current.poll()

    // Should not call immediately
    expect(pollingFn).not.toHaveBeenCalled()

    // Wait past debounce delay
    await new Promise(resolve => setTimeout(resolve, 250))

    await waitFor(() => {
      expect(pollingFn).toHaveBeenCalledTimes(1)
    })
  })

  it('should reset debounce on subsequent calls', { timeout: 5000 }, async () => {
    vi.useRealTimers()
    const pollingFn = vi.fn(async () => 'data')

    const { result } = renderHook(() =>
      useDebouncedPolling(pollingFn, { interval: 1000 }, 200)
    )

    result.current.poll()

    // Wait 100ms (before debounce delay)
    await new Promise(resolve => setTimeout(resolve, 100))

    // Poll again - should reset debounce
    result.current.poll()

    // Wait another 100ms (total 200ms from first call)
    await new Promise(resolve => setTimeout(resolve, 100))

    // Should not have called yet because debounce was reset
    expect(pollingFn).not.toHaveBeenCalled()

    // Wait another 150ms (total 250ms from second call)
    await new Promise(resolve => setTimeout(resolve, 150))

    await waitFor(() => {
      expect(pollingFn).toHaveBeenCalledTimes(1)
    })
  })
})
