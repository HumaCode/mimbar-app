import { join } from 'node:path'
import { app, BrowserWindow, ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-contract'
import { downloadYouTubeAudio, fetchYouTubeTrackInfo } from '../infrastructure/youtube-service'

export function registerYouTubeHandlers(deps: { getMainWindow: () => BrowserWindow | null }): void {
  ipcMain.handle(IPC_CHANNELS.YOUTUBE_GET_INFO, (_event, url: string) => fetchYouTubeTrackInfo(url))

  ipcMain.handle(
    IPC_CHANNELS.YOUTUBE_DOWNLOAD_AUDIO,
    (_event, payload: { videoId: string; title: string }) => {
      const userData = app.getPath('userData')
      return downloadYouTubeAudio({
        videoId: payload.videoId,
        title: payload.title,
        downloadsDir: join(userData, 'youtube-audio'),
        binDir: join(userData, 'bin'),
        onProgress: (progress) => {
          const mainWin = deps.getMainWindow()
          if (mainWin && !mainWin.isDestroyed()) {
            mainWin.webContents.send(IPC_CHANNELS.YOUTUBE_DOWNLOAD_PROGRESS, progress)
          }
        },
      })
    },
  )
}
