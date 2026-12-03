import { BrowserWindow, ipcMain, screen } from 'electron'
import { IPC_CHANNELS, type DisplayInfo, type RemoteCommand } from '@shared/ipc-contract'
import { getDesktopWallpaperDataUrl } from '../infrastructure/desktop-wallpaper'
import type { RemoteControlServer } from '../infrastructure/remote-server'
import { OutputWindowManager } from '../windows/output-window'

function listAllDisplays(): DisplayInfo[] {
  const primaryId = screen.getPrimaryDisplay().id
  return screen.getAllDisplays().map((display, index) => ({
    id: display.id,
    label: display.label || (display.id === primaryId ? 'Layar Utama' : `Monitor ${index + 1}`),
    isPrimary: display.id === primaryId,
    bounds: { ...display.bounds },
  }))
}

export function registerDisplayHandlers(deps: {
  getMainWindow: () => BrowserWindow | null
  outputWindowManager: OutputWindowManager
  remoteServer: RemoteControlServer
}): void {
  deps.outputWindowManager.setOnClosed(() => {
    const mainWin = deps.getMainWindow()
    if (mainWin && !mainWin.isDestroyed()) {
      mainWin.webContents.send(IPC_CHANNELS.OUTPUT_CLOSED_BY_USER)
    }
  })

  const notifyDisplaysChanged = () => {
    const mainWin = deps.getMainWindow()
    if (mainWin && !mainWin.isDestroyed()) {
      mainWin.webContents.send(IPC_CHANNELS.DISPLAY_CHANGED, listAllDisplays())
    }
  }

  screen.on('display-added', notifyDisplaysChanged)
  screen.on('display-removed', notifyDisplaysChanged)

  ipcMain.handle(IPC_CHANNELS.DISPLAY_LIST, (): DisplayInfo[] => listAllDisplays())
  ipcMain.handle(IPC_CHANNELS.APP_GET_DESKTOP_WALLPAPER, () => getDesktopWallpaperDataUrl())

  ipcMain.handle(IPC_CHANNELS.OUTPUT_OPEN, (_event, displayId: number) => {
    deps.outputWindowManager.openOnDisplay(displayId)
  })

  ipcMain.handle(IPC_CHANNELS.OUTPUT_CLOSE, () => {
    deps.outputWindowManager.close()
  })

  ipcMain.handle(IPC_CHANNELS.OUTPUT_GET_STATE, () => deps.outputWindowManager.getLastState())

  ipcMain.on(IPC_CHANNELS.OUTPUT_SYNC_STATE, (event, state: unknown) => {
    const mainWin = deps.getMainWindow()
    if (mainWin && !mainWin.isDestroyed() && event.sender !== mainWin.webContents) {
      return
    }
    deps.outputWindowManager.syncState(state)
    deps.remoteServer.broadcastState(state)
  })

  ipcMain.on(IPC_CHANNELS.OUTPUT_DISPATCH_ACTION, (_event, action: RemoteCommand) => {
    const mainWin = deps.getMainWindow()
    if (mainWin && !mainWin.isDestroyed()) {
      mainWin.webContents.send(IPC_CHANNELS.OUTPUT_DISPATCH_ACTION, action)
    }
  })
}
