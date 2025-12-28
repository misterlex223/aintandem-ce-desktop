/**
 * Secure authentication utilities
 *
 * This module provides token-based authentication instead of direct password injection.
 * Tokens are generated per-session and have limited lifetime.
 */

import { randomBytes, createHash, timingSafeEqual } from 'crypto'

/**
 * Token configuration
 */
const TOKEN_CONFIG = {
  LENGTH: 32, // bytes
  EXPIRY_MS: 24 * 60 * 60 * 1000, // 24 hours
  REFRESH_THRESHOLD_MS: 2 * 60 * 60 * 1000 // 2 hours - refresh if token is older than this
}

/**
 * Auth token data
 */
export interface AuthToken {
  token: string
  expiresAt: number
  createdAt: number
  userId: string
}

/**
 * Token storage (in-memory only, cleared on app restart)
 */
class TokenStore {
  private tokens = new Map<string, AuthToken>()

  /**
   * Generate a new secure token
   */
  generate(userId: string): AuthToken {
    const now = Date.now()
    const tokenData: AuthToken = {
      token: randomBytes(TOKEN_CONFIG.LENGTH).toString('hex'),
      expiresAt: now + TOKEN_CONFIG.EXPIRY_MS,
      createdAt: now,
      userId
    }

    this.tokens.set(tokenData.token, tokenData)
    return tokenData
  }

  /**
   * Validate a token
   */
  validate(token: string): AuthToken | null {
    const tokenData = this.tokens.get(token)
    if (!tokenData) {
      return null
    }

    if (Date.now() > tokenData.expiresAt) {
      this.tokens.delete(token)
      return null
    }

    return tokenData
  }

  /**
   * Refresh a token if it's close to expiry
   */
  refreshIfNeeded(token: string): AuthToken | null {
    const tokenData = this.validate(token)
    if (!tokenData) {
      return null
    }

    const age = Date.now() - tokenData.createdAt
    if (age > TOKEN_CONFIG.REFRESH_THRESHOLD_MS) {
      // Generate new token
      this.tokens.delete(token)
      return this.generate(tokenData.userId)
    }

    return tokenData
  }

  /**
   * Revoke a token
   */
  revoke(token: string): void {
    this.tokens.delete(token)
  }

  /**
   * Revoke all tokens for a user
   */
  revokeAllForUser(userId: string): void {
    for (const [token, data] of this.tokens.entries()) {
      if (data.userId === userId) {
        this.tokens.delete(token)
      }
    }
  }

  /**
   * Clear all expired tokens
   */
  clearExpired(): void {
    const now = Date.now()
    for (const [token, data] of this.tokens.entries()) {
      if (now > data.expiresAt) {
        this.tokens.delete(token)
      }
    }
  }

  /**
   * Get token count (for monitoring)
   */
  getCount(): number {
    return this.tokens.size
  }
}

// Singleton instance
const tokenStore = new TokenStore()

// Clear expired tokens every hour
setInterval(() => {
  tokenStore.clearExpired()
}, 60 * 60 * 1000)

/**
 * Generate auth token for a user
 */
export function generateAuthToken(userId: string): string {
  const tokenData = tokenStore.generate(userId)
  return tokenData.token
}

/**
 * Validate auth token
 */
export function validateAuthToken(token: string): { valid: boolean; userId?: string } {
  const tokenData = tokenStore.validate(token)
  if (tokenData) {
    return { valid: true, userId: tokenData.userId }
  }
  return { valid: false }
}

/**
 * Refresh auth token if needed
 */
export function refreshAuthTokenIfNeeded(token: string): { token: string; refreshed: boolean } | null {
  const tokenData = tokenStore.refreshIfNeeded(token)
  if (tokenData) {
    return {
      token: tokenData.token,
      refreshed: tokenData.token !== token
    }
  }
  return null
}

/**
 * Revoke auth token
 */
export function revokeAuthToken(token: string): void {
  tokenStore.revoke(token)
}

/**
 * Create a secure auth header value
 */
export function createAuthHeader(token: string): string {
  return `Bearer ${token}`
}

/**
 * Parse auth header and validate token
 */
export function parseAndValidateAuthHeader(header: string): { valid: boolean; userId?: string } {
  if (!header.startsWith('Bearer ')) {
    return { valid: false }
  }

  const token = header.substring(7)
  return validateAuthToken(token)
}

/**
 * Hash token for comparison (timing-safe)
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/**
 * Timing-safe token comparison
 */
export function compareTokens(token1: string, token2: string): boolean {
  const hash1 = createHash('sha256').update(token1).digest()
  const hash2 = createHash('sha256').update(token2).digest()

  if (hash1.length !== hash2.length) {
    return false
  }

  return timingSafeEqual(hash1, hash2)
}

/**
 * Get token store (for testing/monitoring)
 */
export function getTokenStore(): TokenStore {
  return tokenStore
}
