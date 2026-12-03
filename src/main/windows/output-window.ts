import { join } from 'node:path'
import { app, BrowserWindow, screen } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-contract'

function resolveAppIconPath(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'icon.png')
    : join(__dirname, '../../build/icon.png')
}

export class OutputWindowManager {
  private outputWindow: BrowserWindow | null = null
  private lastState: unknown = null
  private onClosedCallback: (() => void) | null = null

  setOnClosed(callback: () => void): void {
    this.onClosedCallback = callback
  }

  openOnDisplay(displayId: number): void {
    const displays = screen.getAllDisplays()
    const primary = screen.getPrimaryDisplay()
    const targetDisplay = displays.find((d) => d.id === displayId) ?? primary

    if (this.outputWindow && !this.outputWindow.isDestroyed()) {
      this.outputWindow.setBounds(targetDisplay.bounds)
      this.outputWindow.setFullScreen(true)
      this.outputWindow.focus()
      if (this.lastState !== null) {
        this.outputWindow.webContents.send(IPC_CHANNELS.OUTPUT_SYNC_STATE, this.lastState)
      }
      return
    }

    const win = new BrowserWindow({
      x: targetDisplay.bounds.x,
      y: targetDisplay.bounds.y,
      width: targetDisplay.bounds.width,
      height: targetDisplay.bounds.height,
      fullscreen: true,
      fullscreenable: true,
      autoHideMenuBar: true,
      icon: resolveAppIconPath(),
      backgroundColor: '#ECEAE4',
      show: false,
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    })

    win.on('ready-to-show', () => {
      win.setBounds(targetDisplay.bounds)
      win.show()
      win.setFullScreen(true)
      win.focus()
      if (this.lastState !== null) {
        win.webContents.send(IPC_CHANNELS.OUTPUT_SYNC_STATE, this.lastState)
      }
    })

    win.webContents.on('did-finish-load', () => {
      if (!win.isDestroyed()) {
        if (!win.isFullScreen()) {
          win.setFullScreen(true)
        }
        if (this.lastState !== null) {
          win.webContents.send(IPC_CHANNELS.OUTPUT_SYNC_STATE, this.lastState)
        }
      }
    })

    win.on('closed', () => {
      this.outputWindow = null
      this.onClosedCallback?.()
    })

    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

    const rendererUrl =
      process.env['ELECTRON_RENDERER_URL'] || process.env['MIMBAR_INTERNAL_RENDERER_URL']

    if (rendererUrl) {
      const url = new URL(rendererUrl)
      url.searchParams.set('mode', 'output')
      void win.loadURL(url.toString())
    } else {
      void win.loadFile(join(__dirname, '../renderer/index.html'), {
        query: { mode: 'output' },
      })
    }

    this.outputWindow = win
  }

  close(): void {
    if (this.outputWindow && !this.outputWindow.isDestroyed()) {
      this.outputWindow.close()
    }
    this.outputWindow = null
  }

  getLastState(): unknown {
    return this.lastState
  }

  syncState(state: unknown): void {
    this.lastState = state
    if (this.outputWindow && !this.outputWindow.isDestroyed()) {
      this.outputWindow.webContents.send(IPC_CHANNELS.OUTPUT_SYNC_STATE, state)
    }
  }
}
