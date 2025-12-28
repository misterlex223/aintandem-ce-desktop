/**
 * CORS utilities for secure cross-origin requests
 */

import { URL } from 'url'

/**
 * Allowed origins configuration
 * These should be the exact origins that are allowed to access the API
 */
const ALLOWED_ORIGINS = [
  'https://kai-frontend-dev.ambmh.app',
  'https://console.aintandem.org'
]

/**
 * Development origins (only allowed in development mode)
 */
const DEV_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173', // Vite dev server
  'http://localhost:8080'
]

/**
 * Localhost port ranges for services
 */
const LOCALHOST_SERVICE_PORTS = new Set([
  9900, // Orchestrator
  8443, // Code Server
  6333, // Additional services
  7474,
  7687
])

/**
 * Rate limiting configuration
 */
const RATE_LIMIT_CONFIG = {
  MAX_REQUESTS_PER_MINUTE: 60,
  MAX_REQUESTS_PER_SECOND: 10
}

/**
 * Request tracker for rate limiting
 */
class RateLimiter {
  private requests = new Map<string, number[]>()
  private cleanupInterval: NodeJS.Timeout

  constructor() {
    // Clean up old request records every minute
    this.cleanupInterval = setInterval(() => {
      this.cleanup()
    }, 60000)
  }

  /**
   * Check if a request should be rate limited
   */
  isAllowed(origin: string, limit: number = RATE_LIMIT_CONFIG.MAX_REQUESTS_PER_MINUTE): boolean {
    const now = Date.now()
    const oneMinuteAgo = now - 60000

    let requests = this.requests.get(origin)
    if (!requests) {
      requests = []
      this.requests.set(origin, requests)
    }

    // Filter out requests older than 1 minute
    requests = requests.filter(timestamp => timestamp > oneMinuteAgo)

    // Check if limit is exceeded
    if (requests.length >= limit) {
      return false
    }

    // Add current request
    requests.push(now)
    this.requests.set(origin, requests)
    return true
  }

  /**
   * Clean up old request records
   */
  private cleanup() {
    const now = Date.now()
    const oneMinuteAgo = now - 60000

    for (const [origin, requests] of this.requests.entries()) {
      const validRequests = requests.filter(timestamp => timestamp > oneMinuteAgo)
      if (validRequests.length === 0) {
        this.requests.delete(origin)
      } else {
        this.requests.set(origin, validRequests)
      }
    }
  }

  /**
   * Get request count for an origin
   */
  getRequestCount(origin: string): number {
    const requests = this.requests.get(origin)
    if (!requests) return 0

    const oneMinuteAgo = Date.now() - 60000
    return requests.filter(timestamp => timestamp > oneMinuteAgo).length
  }

  /**
   * Reset rate limiting for an origin
   */
  reset(origin: string): void {
    this.requests.delete(origin)
  }

  /**
   * Clean up interval
   */
  destroy() {
    clearInterval(this.cleanupInterval)
  }
}

// Singleton rate limiter instance
const rateLimiter = new RateLimiter()

/**
 * Check if an origin is allowed
 *
 * @param origin - The origin to check
 * @param isDev - Whether we're in development mode
 * @returns True if the origin is allowed
 */
export function isOriginAllowed(origin: string, isDev = false): boolean {
  // Check exact match first
  if (ALLOWED_ORIGINS.includes(origin)) {
    return true
  }

  // Check development origins if in dev mode
  if (isDev && DEV_ORIGINS.includes(origin)) {
    return true
  }

  // Check localhost with specific ports
  try {
    const url = new URL(origin)
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      const hostname = url.hostname.toLowerCase()

      // Allow localhost with specific service ports
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        const port = parseInt(url.port, 10)
        return LOCALHOST_SERVICE_PORTS.has(port)
      }

      // Allow 0.0.0.0 with specific service ports (common in containerized environments)
      if (hostname === '0.0.0.0') {
        const port = parseInt(url.port, 10)
        return LOCALHOST_SERVICE_PORTS.has(port)
      }
    }
  } catch {
    // Invalid URL, not allowed
    return false
  }

  return false
}

/**
 * Get CORS headers for a response
 *
 * @param origin - The requesting origin
 * @param isDev - Whether we're in development mode
 * @returns CORS headers object
 */
export function getCORSHeaders(origin: string, isDev = false): Record<string, string[]> {
  if (!isOriginAllowed(origin, isDev)) {
    return {}
  }

  return {
    'Access-Control-Allow-Origin': [origin],
    'Access-Control-Allow-Methods': ['GET, POST, PUT, DELETE, OPTIONS'],
    'Access-Control-Allow-Headers': ['X-Requested-With, Content-Type, Authorization'],
    'Access-Control-Allow-Credentials': ['true'],
    'Access-Control-Max-Age': ['86400'] // 24 hours
  }
}

/**
 * Check if a request should be rate limited
 *
 * @param origin - The requesting origin
 * @returns True if the request is allowed
 */
export function checkRateLimit(origin: string): boolean {
  return rateLimiter.isAllowed(origin)
}

/**
 * Get the current request count for an origin
 *
 * @param origin - The origin to check
 * @returns The number of requests in the last minute
 */
export function getRequestCount(origin: string): number {
  return rateLimiter.getRequestCount(origin)
}

/**
 * Reset rate limiting for an origin
 *
 * @param origin - The origin to reset
 */
export function resetRateLimit(origin: string): void {
  rateLimiter.reset(origin)
}

/**
 * Validate a request origin and check rate limiting
 *
 * @param origin - The requesting origin
 * @param isDev - Whether we're in development mode
 * @returns Object with allowed status and headers
 */
export function validateRequest(origin: string, isDev = false): {
  allowed: boolean
  rateLimited: boolean
  headers: Record<string, string[]>
} {
  const allowed = isOriginAllowed(origin, isDev)
  if (!allowed) {
    return { allowed: false, rateLimited: false, headers: {} }
  }

  const rateLimited = !checkRateLimit(origin)
  if (rateLimited) {
    return { allowed: true, rateLimited: true, headers: {} }
  }

  return {
    allowed: true,
    rateLimited: false,
    headers: getCORSHeaders(origin, isDev)
  }
}

/**
 * Get the list of allowed origins (for debugging)
 */
export function getAllowedOrigins(isDev = false): string[] {
  const origins = [...ALLOWED_ORIGINS]
  if (isDev) {
    origins.push(...DEV_ORIGINS)
  }
  return origins
}

/**
 * Add an allowed origin dynamically (for testing or configuration)
 *
 * @param origin - The origin to add
 */
export function addAllowedOrigin(origin: string): void {
  if (!ALLOWED_ORIGINS.includes(origin)) {
    ALLOWED_ORIGINS.push(origin)
  }
}

/**
 * Remove an allowed origin
 *
 * @param origin - The origin to remove
 */
export function removeAllowedOrigin(origin: string): void {
  const index = ALLOWED_ORIGINS.indexOf(origin)
  if (index > -1) {
    ALLOWED_ORIGINS.splice(index, 1)
  }
}

/**
 * Add a localhost service port
 *
 * @param port - The port to add
 */
export function addLocalhostPort(port: number): void {
  LOCALHOST_SERVICE_PORTS.add(port)
}

/**
 * Remove a localhost service port
 *
 * @param port - The port to remove
 */
export function removeLocalhostPort(port: number): void {
  LOCALHOST_SERVICE_PORTS.delete(port)
}
