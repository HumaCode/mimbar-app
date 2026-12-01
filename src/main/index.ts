import { join } from 'node:path'
import { app, BrowserWindow, ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-contract'
import { registerMediaProtocolHandler, registerMediaScheme } from './infrastructure/media-protocol'
import { PresetFileStore } from './infrastructure/preset-file-store'
import { registerDialogHandlers } from './ipc/dialog-handlers'
import { registerPresetHandlers } from './ipc/preset-handlers'
import { createMainWindow } from './windows/main-window'

registerMediaScheme()

function registerIpcHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => app.getVersion())
  registerDialogHandlers()
  const presetStore = new PresetFileStore(join(app.getPath('userData'), 'presets'))
  registerPresetHandlers(presetStore)
}

app.whenReady().then(() => {
  registerMediaProtocolHandler()
  registerIpcHandlers()
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
