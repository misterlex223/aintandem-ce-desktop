/**
 * Secure authentication bridge for AInTandem services
 *
 * This module provides secure credential injection without exposing
 * passwords directly to the renderer process.
 */

import { getConfigStore } from '../config/config-store'
import { generateAuthToken } from '../utils/auth'

/**
 * Auth credential types
 */
export type ServiceType = 'orchestrator' | 'codeserver'

/**
 * Secure credentials interface
 */
export interface SecureCredentials {
  username: string
  authToken: string // Token instead of password
  serviceUrl: string
  expiresAt: number
}

/**
 * Get secure credentials for a service
 * Returns a token that can be validated by the service
 */
export async function getSecureCredentials(serviceType: ServiceType): Promise<SecureCredentials | null> {
  try {
    const configStore = await getConfigStore()
    const config = configStore.getConfig()

    let username: string
    let port: number

    if (serviceType === 'orchestrator') {
      username = config.services.orchestrator.username || 'admin'
      port = config.services.orchestrator.port
    } else {
      // Code server
      username = 'codeserver' // Code server uses fixed username
      port = config.services.codeServer.port
    }

    // Generate auth token
    const authToken = generateAuthToken(username)

    // Token expires in 24 hours
    const expiresAt = Date.now() + (24 * 60 * 60 * 1000)

    return {
      username,
      authToken,
      serviceUrl: `http://localhost:${port}`,
      expiresAt
    }
  } catch (error) {
    console.error('Failed to get secure credentials:', error)
    return null
  }
}

/**
 * Get backend credentials (for backward compatibility)
 * This should be replaced with token-based auth in the future
 */
export async function getBackendCredentials(): Promise<{ username: string; password: string } | null> {
  try {
    const configStore = await getConfigStore()
    const config = configStore.getConfig()

    const username = config.services.orchestrator.username || 'admin'
    const password = config.services.orchestrator.password

    if (!password) {
      console.warn('No password configured for orchestrator service')
      return null
    }

    return { username, password }
  } catch (error) {
    console.error('Failed to get backend credentials:', error)
    return null
  }
}

/**
 * Validate credentials for a service
 */
export async function validateServiceCredentials(
  serviceType: ServiceType,
  username: string,
  token: string
): Promise<boolean> {
  // In a real implementation, this would validate the token against the service
  // For now, we just check if the token format is valid
  const authResult = await import('../utils/auth').then(m => m.validateAuthToken(token))
  return authResult.valid && authResult.userId === username
}
