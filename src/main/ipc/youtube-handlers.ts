import { join } from 'node:path'
import { app, BrowserWindow, ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-contract'
import {
  downloadYouTubeSlotVideo,
  resolveOrDownloadMediaLink,
} from '../infrastructure/media-link-service'
import { downloadYouTubeAudio, fetchYouTubeTrackInfo } from '../infrastructure/youtube-service'

export function registerYouTubeHandlers(deps: { getMainWindow: () => BrowserWindow | null }): void {
  const sendProgress = (channel: string, progress: unknown) => {
    const mainWin = deps.getMainWindow()
    if (mainWin && !mainWin.isDestroyed()) {
      mainWin.webContents.send(channel, progress)
    }
  }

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
        onProgress: (progress) => sendProgress(IPC_CHANNELS.YOUTUBE_DOWNLOAD_PROGRESS, progress),
      })
    },
  )

  ipcMain.handle(
    IPC_CHANNELS.MEDIA_RESOLVE_LINK,
    (_event, payload: { slotId: string; url: string }) => {
      const userData = app.getPath('userData')
      return resolveOrDownloadMediaLink({
        slotId: payload.slotId,
        url: payload.url,
        downloadsDir: join(userData, 'slot-downloads'),
        binDir: join(userData, 'bin'),
        onProgress: (progress) => sendProgress(IPC_CHANNELS.MEDIA_LINK_PROGRESS, progress),
      })
    },
  )

  ipcMain.handle(
    IPC_CHANNELS.MEDIA_DOWNLOAD_YOUTUBE_VIDEO,
    (_event, payload: { slotId: string; videoId: string; title: string }) => {
      const userData = app.getPath('userData')
      return downloadYouTubeSlotVideo({
        slotId: payload.slotId,
        videoId: payload.videoId,
        title: payload.title,
        downloadsDir: join(userData, 'slot-downloads'),
        binDir: join(userData, 'bin'),
        onProgress: (progress) => sendProgress(IPC_CHANNELS.MEDIA_LINK_PROGRESS, progress),
      })
    },
  )
}
