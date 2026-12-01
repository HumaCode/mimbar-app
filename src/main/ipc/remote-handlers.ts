import { BrowserWindow, ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-contract'
import { RemoteControlServer } from '../infrastructure/remote-server'

export function registerRemoteHandlers(deps: {
  getMainWindow: () => BrowserWindow | null
  remoteServer: RemoteControlServer
}): void {
  deps.remoteServer.setOnCommand((command) => {
    const mainWin = deps.getMainWindow()
    if (mainWin && !mainWin.isDestroyed()) {
      mainWin.webContents.send(IPC_CHANNELS.OUTPUT_DISPATCH_ACTION, command)
    }
  })

  ipcMain.handle(IPC_CHANNELS.REMOTE_START, (_event, port?: number) =>
    deps.remoteServer.start(port),
  )
  ipcMain.handle(IPC_CHANNELS.REMOTE_STOP, () => deps.remoteServer.stop())
  ipcMain.handle(IPC_CHANNELS.REMOTE_STATUS, () => deps.remoteServer.getStatus())
}

