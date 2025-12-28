/**
 * IPC handlers aggregator
 *
 * This module registers all IPC handlers with the main process.
 * Handlers are organized by domain for better maintainability.
 */

import { registerRuntimeHandlers } from './runtime-handlers'
import { registerContainerHandlers } from './container-handlers'
import { registerConfigHandlers } from './config-handlers'
import { registerServiceHandlers } from './service-handlers'
import { registerWindowHandlers } from './window-handlers'
import { registerAppHandlers } from './app-handlers'
import { registerUpdateHandlers, setMainWindowForUpdates, clearMainWindowForUpdates } from './update-handlers'
import { registerProxyHandlers } from './proxy-handlers'

export interface IPCHandlerOptions {
  openAInTandemWindow: () => Promise<void>
  openDashboardWindow: () => Promise<void>
  openCodeServerWindow: () => Promise<void>
}

/**
 * Register all IPC handlers
 */
export function registerAllIPCHandlers(options: IPCHandlerOptions): void {
  // Register basic handlers first
  registerRuntimeHandlers()
  registerContainerHandlers()
  registerConfigHandlers()
  registerServiceHandlers()
  registerAppHandlers()
  registerProxyHandlers()
  registerUpdateHandlers()

  // Register window handlers with the provided functions
  registerWindowHandlers(options)
}

/**
 * Update the main window reference for update handlers
 */
export function setMainWindow(window: Electron.BrowserWindow): void {
  setMainWindowForUpdates(window)
}

/**
 * Clear the main window reference
 */
export function clearMainWindow(): void {
  clearMainWindowForUpdates()
}

/**
 * Unregister all IPC handlers (for cleanup/testing)
 */
export function unregisterAllIPCHandlers(): void {
  // Note: Electron doesn't provide a clean way to remove all handlers
  // This is a placeholder for future cleanup implementation
}

// Export individual handler modules for testing
export { registerRuntimeHandlers } from './runtime-handlers'
export { registerContainerHandlers } from './container-handlers'
export { registerConfigHandlers } from './config-handlers'
export { registerServiceHandlers } from './service-handlers'
export { registerWindowHandlers, unregisterWindowHandlers } from './window-handlers'
export { registerAppHandlers } from './app-handlers'
export { registerUpdateHandlers } from './update-handlers'
export { registerProxyHandlers } from './proxy-handlers'
