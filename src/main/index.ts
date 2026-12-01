import { join } from 'node:path'
import { app, BrowserWindow, ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-contract'
import { registerMediaProtocolHandler, registerMediaScheme } from './infrastructure/media-protocol'
import { PresetFileStore } from './infrastructure/preset-file-store'
import { RemoteControlServer } from './infrastructure/remote-server'
import { registerDialogHandlers } from './ipc/dialog-handlers'
import { registerDisplayHandlers } from './ipc/display-handlers'
import { registerPresetHandlers } from './ipc/preset-handlers'
import { registerRemoteHandlers } from './ipc/remote-handlers'
import { createMainWindow } from './windows/main-window'
import { OutputWindowManager } from './windows/output-window'

registerMediaScheme()

let mainWindow: BrowserWindow | null = null
const outputWindowManager = new OutputWindowManager()
const remoteServer = new RemoteControlServer()

function registerIpcHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => app.getVersion())
  registerDialogHandlers()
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
}

app.whenReady().then(() => {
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
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
