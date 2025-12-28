# IPC Handlers Migration Guide

## Overview

The IPC handlers have been reorganized into domain-specific files for better maintainability. The old handlers remain in `src/main/index.ts` for backward compatibility during the migration period.

## New Structure

```
src/main/ipc/
├── index.ts                    # Aggregator and registration
├── runtime-handlers.ts         # Runtime operations
├── container-handlers.ts       # Container, image, network, volume operations
├── config-handlers.ts          # Configuration operations
├── service-handlers.ts         # Service management operations
├── window-handlers.ts          # Window operations
├── app-handlers.ts             # App information
├── update-handlers.ts          # Auto-updater operations
└── proxy-handlers.ts           # API proxy operations
```

## Migration Steps

### Step 1: Import the new handlers

Add this import near the top of `src/main/index.ts`:

```typescript
import { registerAllIPCHandlers, setMainWindow, clearMainWindow } from './ipc'
```

### Step 2: Register the handlers

Replace the existing IPC handler registration (lines 1140-1600+) with:

```typescript
// Register all IPC handlers
registerAllIPCHandlers({
  openAInTandemWindow: async () => {
    await openAInTandemWindow()
  },
  openDashboardWindow: async () => {
    await openDashboardWindow()
  },
  openCodeServerWindow: async () => {
    await openCodeServerWindow()
  }
})

// Set main window for update handlers
mainWindow.on('ready-to-show', () => {
  setMainWindow(mainWindow)
})

// Clear main window reference on close
mainWindow.on('closed', () => {
  clearMainWindow()
})
```

### Step 3: Remove old handlers

Once the new handlers are confirmed working, remove all the old `ipcMain.handle()` and `ipcMain.on()` calls from `src/main/index.ts`.

### Step 4: Update auto-updater setup

The auto-updater event handlers have been moved to `update-handlers.ts`. Remove the old auto-updater event listener setup from `src/main/index.ts`.

## Handler Mapping

| Old Handler Location | New Handler File |
|---------------------|------------------|
| `runtime:getType` | `runtime-handlers.ts` |
| `runtime:getSystemInfo` | `runtime-handlers.ts` |
| `runtime:detectAvailable` | `runtime-handlers.ts` |
| `runtime:switch` | `runtime-handlers.ts` |
| `runtime:restart` | `runtime-handlers.ts` |
| `runtime:setupBundled` | `runtime-handlers.ts` |
| `container:*` | `container-handlers.ts` |
| `image:*` | `container-handlers.ts` |
| `network:*` | `container-handlers.ts` |
| `volume:*` | `container-handlers.ts` |
| `system:prune` | `container-handlers.ts` |
| `config:*` | `config-handlers.ts` |
| `service:*` | `service-handlers.ts` |
| `open-*-window` | `window-handlers.ts` |
| `app:getInfo` | `app-handlers.ts` |
| `update:*` | `update-handlers.ts` |
| `api-proxy:request` | `proxy-handlers.ts` |

## Testing Checklist

- [ ] Runtime detection and switching works
- [ ] Container operations (list, start, stop, remove, restart) work
- [ ] Image operations (list, pull, remove) work
- [ ] Network and volume operations work
- [ ] Configuration get/set/update works
- [ ] Service start/stop/restart works
- [ ] Window opening works
- [ ] Auto-updater check/download/install works
- [ ] API proxy requests work

## Notes

- The new handlers are functionally equivalent to the old ones
- The `setupAutoUpdater()` function in `index.ts` can be removed once migration is complete
- Update handler events are now managed through `setMainWindow()` and `clearMainWindow()`
