import { join } from 'node:path'
import { app, BrowserWindow, shell } from 'electron'

function resolveAppIconPath(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'icon.png')
    : join(__dirname, '../../build/icon.png')
}

export function createMainWindow(): BrowserWindow {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    icon: resolveAppIconPath(),
    backgroundColor: '#F9F8F4',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // Batasi pembukaan jendela baru dan navigasi eksternal sesuai keamanan Electron
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const devServerUrl = process.env['ELECTRON_RENDERER_URL']
    const isAllowedDev = devServerUrl ? navigationUrl.startsWith(devServerUrl) : false
    const isLocalFile = navigationUrl.startsWith('file://')
    if (!isAllowedDev && !isLocalFile) {
      event.preventDefault()
    }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    void mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void mainWindow.loadFile(join(__dirname, '../../renderer/index.html'))
  }

  return mainWindow
}
