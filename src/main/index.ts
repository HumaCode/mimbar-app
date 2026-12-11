import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, session } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-contract'
import { registerMediaProtocolHandler, registerMediaScheme } from './infrastructure/media-protocol'
import { PresetFileStore } from './infrastructure/preset-file-store'
import { RemoteControlServer } from './infrastructure/remote-server'
import { startRendererServer, type InternalRendererServer } from './infrastructure/renderer-server'
import { OutputBackgroundStore } from './infrastructure/output-background-store'
import { registerDialogHandlers } from './ipc/dialog-handlers'
import { registerDisplayHandlers } from './ipc/display-handlers'
import { registerPresetHandlers } from './ipc/preset-handlers'
import { registerRemoteHandlers } from './ipc/remote-handlers'
import { registerYouTubeHandlers } from './ipc/youtube-handlers'
import { createMainWindow } from './windows/main-window'
import { OutputWindowManager } from './windows/output-window'

// Uji e2e memakai folder data terpisah agar preset & pengaturan operator tidak tersentuh.
if (process.env.MIMBAR_USER_DATA_DIR) {
  app.setPath('userData', process.env.MIMBAR_USER_DATA_DIR)
}

registerMediaScheme()

let mainWindow: BrowserWindow | null = null
let rendererServer: InternalRendererServer | null = null
const outputWindowManager = new OutputWindowManager()
const remoteServer = new RemoteControlServer()

function registerIpcHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => app.getVersion())
  registerDialogHandlers(
    new OutputBackgroundStore(join(app.getPath('userData'), 'output-background.json')),
  )
  const presetStore = new PresetFileStore(join(app.getPath('userData'), 'presets'))
  registerPresetHandlers(presetStore)
  registerDisplayHandlers({
    getMainWindow: () => mainWindow,
    outputWindowManager,
    remoteServer,
  })
  registerRemoteHandlers({
    getMainWindow: () => mainWindow,
    remoteServer,
  })
  registerYouTubeHandlers({
    getMainWindow: () => mainWindow,
    presetStore,
  })
}

function configureYouTubeEmbedHeaders(): void {
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ['https://www.youtube.com/*', 'https://www.youtube-nocookie.com/*'] },
    (details, callback) => {
      const headers = { ...details.requestHeaders }
      if (!headers['Referer'] || headers['Referer'].startsWith('file://')) {
        headers['Referer'] = 'https://www.youtube.com/'
      }
      if (!headers['Origin'] || headers['Origin'].startsWith('file://')) {
        headers['Origin'] = 'https://www.youtube.com'
      }
      callback({ requestHeaders: headers })
    },
  )
}

app.whenReady().then(async () => {
  if (!process.env['ELECTRON_RENDERER_URL']) {
    rendererServer = await startRendererServer(join(__dirname, '../renderer'))
    process.env['MIMBAR_INTERNAL_RENDERER_URL'] = rendererServer.url
  }
  configureYouTubeEmbedHeaders()
  registerMediaProtocolHandler()
  registerIpcHandlers()
  mainWindow = createMainWindow()
  mainWindow.on('closed', () => {
    outputWindowManager.close()
    mainWindow = null
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createMainWindow()
    }
  })
})

app.on('before-quit', () => {
  void remoteServer.stop()
  void rendererServer?.close()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
