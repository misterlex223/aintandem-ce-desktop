/**
 * IPC handlers for API proxy operations
 */

import { ipcMain, net } from 'electron'
import { getContainer } from '../di/service-container'

export function registerProxyHandlers(): void {
  ipcMain.handle('api-proxy:request', async (_event, options: { method: string; path: string; headers?: any; body?: any }) => {
    const container = getContainer()
    const configStore = await container.resolve('configStore')
    const orchestratorPort = configStore.getConfig().services?.orchestrator?.port || 9900
    const url = `http://localhost:${orchestratorPort}${options.path}`

    try {
      const request = net.request({
        method: options.method,
        url: url,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        }
      })

      return new Promise((resolve, reject) => {
        let responseBody = ''

        request.on('response', (response) => {
          response.on('data', (chunk) => {
            responseBody += chunk.toString()
          })

          response.on('end', () => {
            resolve({
              statusCode: response.statusCode,
              headers: response.headers,
              data: responseBody
            })
          })
        })

        request.on('error', (error: Error) => {
          // Provide a clearer error message for common connection issues
          if (error.message.includes('ECONNREFUSED') || error.message.includes('ECONNRESET')) {
            console.warn(`API proxy: Backend service not available at localhost:${orchestratorPort}. Please start the AInTandem services from the Dashboard.`)
            reject(new Error(`Backend service not available. Please start the AInTandem services from the Dashboard.`))
          } else {
            reject(error)
          }
        })

        if (options.body) {
          request.write(JSON.stringify(options.body))
        }

        request.end()
      })
    } catch (error) {
      console.error('API proxy request failed:', error)
      throw error
    }
  })
}
