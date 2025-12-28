/**
 * Vitest setup file for Main Process tests
 * This runs before all tests in the Node.js environment
 */

import { afterEach, vi, beforeEach } from 'vitest'

// Mock Electron app methods that would be accessed in main process
const mockApp = {
  isPackaged: false,
  getAppPath: vi.fn(() => '/fake/app/path'),
  getPath: vi.fn((name: string) => {
    const paths: Record<string, string> = {
      userData: '/fake/user/data',
      home: '/fake/home',
      temp: '/fake/temp',
      downloads: '/fake/downloads',
    }
    return paths[name] || `/fake/${name}`
  }),
  setPath: vi.fn(),
  getName: vi.fn(() => 'Kai Desktop'),
  getVersion: vi.fn(() => '1.0.0'),
  getLocale: vi.fn(() => 'en-US'),
  on: vi.fn(),
  once: vi.fn(),
  removeListener: vi.fn(),
  quit: vi.fn(),
  exit: vi.fn(),
  focus: vi.fn(),
  hide: vi.fn(),
  show: vi.fn(),
  setAppUserModelId: vi.fn(),
  setIsDefaultProtocolClient: vi.fn(),
  removeAsDefaultProtocolClient: vi.fn(),
  setAsDefaultProtocolClient: vi.fn(),
  getLoginItemSettings: vi.fn(() => ({ openAtLogin: false })),
  setLoginItemSettings: vi.fn(),
  requestSingleInstanceLock: vi.fn(() => true),
  hasSingleInstanceLock: vi.fn(() => true),
  releaseSingleInstanceLock: vi.fn(),
  setUserTasks: vi.fn(),
  jumpList: {
    categories: [],
  },
}

// Mock Electron BrowserWindow
const mockBrowserWindow = vi.fn().mockImplementation(() => ({
  on: vi.fn(),
  once: vi.fn(),
  removeListener: vi.fn(),
  loadURL: vi.fn(),
  loadFile: vi.fn(),
  webContents: {
    on: vi.fn(),
    once: vi.fn(),
    removeListener: vi.fn(),
    send: vi.fn(),
    executeJavaScript: vi.fn(),
    openDevTools: vi.fn(),
    closeDevTools: vi.fn(),
  },
  close: vi.fn(),
  hide: vi.fn(),
  show: vi.fn(),
  minimize: vi.fn(),
  maximize: vi.fn(),
  unmaximize: vi.fn(),
  isMaximized: vi.fn(() => false),
  setBounds: vi.fn(),
  getBounds: vi.fn(() => ({ x: 0, y: 0, width: 800, height: 600 })),
  setTitle: vi.fn(),
  setMenu: vi.fn(),
  setAutoTopLevel: vi.fn(),
}))

// Mock Electron Tray
const mockTray = {
  on: vi.fn(),
  removeListener: vi.fn(),
  setToolTip: vi.fn(),
  setContextMenu: vi.fn(),
  displayBalloon: vi.fn(),
  destroy: vi.fn(),
}

// Mock Electron Menu
const mockMenu = {
  buildFromTemplate: vi.fn(() => ({})),
  setApplicationMenu: vi.fn(),
  getApplicationMenu: vi.fn(() => ({})),
  sendActionToFirstResponder: vi.fn(),
  popup: vi.fn(),
}

// Mock Electron MenuItem
const mockMenuItem = vi.fn().mockImplementation((options: any) => ({
  ...options,
  on: vi.fn(),
  removeListener: vi.fn(),
}))

// Mock Electron ipcMain
const mockIpcMain = {
  on: vi.fn(),
  once: vi.fn(),
  removeListener: vi.fn(),
  removeAllListeners: vi.fn(),
  handle: vi.fn(),
  handleOnce: vi.fn(),
  removeHandler: vi.fn(),
}

// Mock Electron nativeImage
const mockNativeImage = {
  createFromPath: vi.fn((path: string) => ({ toPNG: vi.fn(() => Buffer.from('fake')) })),
  createFromBuffer: vi.fn(() => ({ toPNG: vi.fn(() => Buffer.from('fake')) })),
  createEmpty: vi.fn(() => ({ toPNG: vi.fn(() => Buffer.alloc(0)) })),
}

// Mock Electron shell
const mockShell = {
  openExternal: vi.fn(),
  openPath: vi.fn(),
  showItemInFolder: vi.fn(),
  trashItem: vi.fn(),
  beep: vi.fn(),
}

// Mock Electron dialog
const mockDialog = {
  showMessageBox: vi.fn(),
  showErrorBox: vi.fn(),
  showOpenDialog: vi.fn(),
  showSaveDialog: vi.fn(),
}

// Set up global mocks
global.mockElectron = {
  app: mockApp,
  BrowserWindow: mockBrowserWindow,
  Tray: vi.fn(() => mockTray),
  Menu: mockMenu,
  MenuItem: mockMenuItem,
  ipcMain: mockIpcMain,
  nativeImage: mockNativeImage,
  shell: mockShell,
  dialog: mockDialog,
}

// Suppress console output in tests unless debugging
const originalError = console.error
beforeAll(() => {
  console.error = (...args: any[]) => {
    const errorMessage = args[0]
    if (typeof errorMessage === 'string' && errorMessage.includes('Error:')) {
      return
    }
    originalError.call(console, ...args)
  }
})

afterAll(() => {
  console.error = originalError
})

// Clean up mocks after each test
afterEach(() => {
  vi.clearAllMocks()
})
