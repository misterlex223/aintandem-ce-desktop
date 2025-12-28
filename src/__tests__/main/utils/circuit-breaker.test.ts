/**
 * Unit tests for Circuit Breaker utility
 * Tests the circuit breaker pattern implementation
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock circuit breaker interface (to be replaced with actual implementation)
interface CircuitBreakerOptions {
  failureThreshold?: number
  resetTimeout?: number
  monitoringPeriod?: number
}

interface CircuitBreakerState {
  isOpen: boolean
  failureCount: number
  lastFailureTime?: number
  lastSuccessTime?: number
}

class CircuitBreaker {
  private state: CircuitBreakerState
  private options: Required<CircuitBreakerOptions>

  constructor(options: CircuitBreakerOptions = {}) {
    this.state = {
      isOpen: false,
      failureCount: 0,
    }
    this.options = {
      failureThreshold: options.failureThreshold ?? 5,
      resetTimeout: options.resetTimeout ?? 60000,
      monitoringPeriod: options.monitoringPeriod ?? 10000,
    }
  }

  getState(): CircuitBreakerState {
    return { ...this.state }
  }

  recordSuccess(): void {
    this.state.failureCount = 0
    this.state.isOpen = false
    this.state.lastSuccessTime = Date.now()
  }

  recordFailure(): void {
    this.state.failureCount += 1
    this.state.lastFailureTime = Date.now()

    if (this.state.failureCount >= this.options.failureThreshold) {
      this.state.isOpen = true
    }
  }

  allowRequest(): boolean {
    if (!this.state.isOpen) {
      return true
    }

    // Check if we should attempt a reset
    if (this.state.lastFailureTime) {
      const timeSinceLastFailure = Date.now() - this.state.lastFailureTime
      if (timeSinceLastFailure >= this.options.resetTimeout) {
        // Attempt to close the circuit
        this.state.isOpen = false
        this.state.failureCount = 0
        return true
      }
    }

    return false
  }

  reset(): void {
    this.state = {
      isOpen: false,
      failureCount: 0,
    }
  }
}

describe('CircuitBreaker', () => {
  let circuitBreaker: CircuitBreaker

  beforeEach(() => {
    circuitBreaker = new CircuitBreaker({
      failureThreshold: 3,
      resetTimeout: 1000,
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialization', () => {
    it('should initialize with circuit closed', () => {
      const state = circuitBreaker.getState()
      expect(state.isOpen).toBe(false)
      expect(state.failureCount).toBe(0)
    })

    it('should use custom failure threshold', () => {
      const customBreaker = new CircuitBreaker({
        failureThreshold: 5,
        resetTimeout: 1000,
      })
      // Record 4 failures (should not open circuit)
      for (let i = 0; i < 4; i++) {
        customBreaker.recordFailure()
      }
      expect(customBreaker.getState().isOpen).toBe(false)

      // One more failure should open the circuit
      customBreaker.recordFailure()
      expect(customBreaker.getState().isOpen).toBe(true)
    })
  })

  describe('recording failures', () => {
    it('should increment failure count on each failure', () => {
      circuitBreaker.recordFailure()
      expect(circuitBreaker.getState().failureCount).toBe(1)

      circuitBreaker.recordFailure()
      expect(circuitBreaker.getState().failureCount).toBe(2)
    })

    it('should open circuit after reaching failure threshold', () => {
      // Record failures up to threshold
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()
      expect(circuitBreaker.getState().isOpen).toBe(false)

      // Third failure should open circuit
      circuitBreaker.recordFailure()
      expect(circuitBreaker.getState().isOpen).toBe(true)
    })

    it('should record last failure time', () => {
      const beforeFailure = Date.now()
      circuitBreaker.recordFailure()
      const afterFailure = Date.now()

      const state = circuitBreaker.getState()
      expect(state.lastFailureTime).toBeGreaterThanOrEqual(beforeFailure)
      expect(state.lastFailureTime).toBeLessThanOrEqual(afterFailure)
    })
  })

  describe('recording success', () => {
    it('should reset failure count on success', () => {
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()
      expect(circuitBreaker.getState().failureCount).toBe(2)

      circuitBreaker.recordSuccess()
      expect(circuitBreaker.getState().failureCount).toBe(0)
    })

    it('should close circuit on success', () => {
      // Open the circuit
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()
      expect(circuitBreaker.getState().isOpen).toBe(true)

      // Success should close it
      circuitBreaker.recordSuccess()
      expect(circuitBreaker.getState().isOpen).toBe(false)
    })

    it('should record last success time', () => {
      const beforeSuccess = Date.now()
      circuitBreaker.recordSuccess()
      const afterSuccess = Date.now()

      const state = circuitBreaker.getState()
      expect(state.lastSuccessTime).toBeGreaterThanOrEqual(beforeSuccess)
      expect(state.lastSuccessTime).toBeLessThanOrEqual(afterSuccess)
    })
  })

  describe('allowing requests', () => {
    it('should allow requests when circuit is closed', () => {
      expect(circuitBreaker.allowRequest()).toBe(true)
    })

    it('should deny requests when circuit is open', () => {
      // Open the circuit
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()

      expect(circuitBreaker.allowRequest()).toBe(false)
    })

    it('should allow requests after reset timeout', async () => {
      // Open the circuit
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()

      expect(circuitBreaker.allowRequest()).toBe(false)

      // Wait for reset timeout
      await new Promise((resolve) => setTimeout(resolve, 1100))

      // Should now allow request (attempt reset)
      expect(circuitBreaker.allowRequest()).toBe(true)
      expect(circuitBreaker.getState().isOpen).toBe(false)
      expect(circuitBreaker.getState().failureCount).toBe(0)
    })
  })

  describe('manual reset', () => {
    it('should reset circuit state', () => {
      // Open the circuit
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()
      circuitBreaker.recordFailure()
      expect(circuitBreaker.getState().isOpen).toBe(true)
      expect(circuitBreaker.getState().failureCount).toBe(3)

      // Reset
      circuitBreaker.reset()
      expect(circuitBreaker.getState().isOpen).toBe(false)
      expect(circuitBreaker.getState().failureCount).toBe(0)
      expect(circuitBreaker.getState().lastFailureTime).toBeUndefined()
    })
  })
})
