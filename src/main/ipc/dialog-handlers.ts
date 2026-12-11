import { stat } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { BrowserWindow, dialog, ipcMain } from 'electron'
import { IPC_CHANNELS, type PickedAudioResult, type PickedMediaResult } from '@shared/ipc-contract'
import { mediaPathRegistry } from '../infrastructure/media-protocol'
import {
  BACKGROUND_IMAGE_EXTENSIONS,
  BACKGROUND_VIDEO_EXTENSIONS,
  backgroundMediaType,
  toPickedBackground,
  type OutputBackgroundStore,
} from '../infrastructure/output-background-store'

const PDF_EXTENSIONS = new Set(['.pdf'])
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.svg'])

const MATERIAL_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.bmp',
  '.mp4',
  '.webm',
  '.mov',
  '.mkv',
  '.m4v',
])

/** Validasi file materi hasil drag & drop sebelum diizinkan untuk protokol media://. */
export async function authorizeDroppedMaterial(
  filePath: unknown,
): Promise<PickedMediaResult | null> {
  if (typeof filePath !== 'string' || !filePath) return null
  if (!MATERIAL_EXTENSIONS.has(extname(filePath).toLowerCase())) return null
  const info = await stat(filePath).catch(() => null)
  if (!info?.isFile()) return null
  return {
    fileName: basename(filePath),
    location: mediaPathRegistry.authorize(filePath),
    mediaType: detectMediaType(filePath),
  }
}

const AUDIO_EXTENSIONS = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'])

async function isExistingFile(filePath: string): Promise<boolean> {
  const info = await stat(filePath).catch(() => null)
  return Boolean(info?.isFile())
}

/** Validasi lagu hasil drag & drop sebelum diizinkan untuk protokol media://. */
export async function authorizeDroppedAudio(filePath: unknown): Promise<PickedAudioResult | null> {
  if (typeof filePath !== 'string' || !filePath) return null
  if (!AUDIO_EXTENSIONS.has(extname(filePath).toLowerCase())) return null
  if (!(await isExistingFile(filePath))) return null
  return { fileName: basename(filePath), location: mediaPathRegistry.authorize(filePath) }
}

/** Validasi gambar/video latar hasil drag & drop, lalu simpan sebagai pilihan latar. */
export async function setDroppedBackground(
  filePath: unknown,
  backgroundStore: OutputBackgroundStore,
): Promise<PickedMediaResult | null> {
  if (typeof filePath !== 'string' || !filePath) return null
  const mediaType = backgroundMediaType(filePath)
  if (!mediaType || !(await isExistingFile(filePath))) return null
  await backgroundStore.save(filePath)
  return toPickedBackground(filePath, mediaType)
}

function detectMediaType(filePath: string): 'video' | 'image' | 'pdf' {
  const ext = extname(filePath).toLowerCase()
  if (PDF_EXTENSIONS.has(ext)) return 'pdf'
  if (IMAGE_EXTENSIONS.has(ext)) return 'image'
  return 'video'
}

export function registerDialogHandlers(backgroundStore: OutputBackgroundStore): void {
  ipcMain.handle(IPC_CHANNELS.DIALOG_PICK_MEDIA, async (): Promise<PickedMediaResult | null> => {
    const parentWindow = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    const result = await dialog.showOpenDialog(parentWindow, {
      title: 'Pilih Materi (PDF, Gambar, atau Video)',
      properties: ['openFile'],
      filters: [
        {
          name: 'Semua Materi',
          extensions: [
            'pdf',
            'png',
            'jpg',
            'jpeg',
            'webp',
            'gif',
            'bmp',
            'mp4',
            'webm',
            'mov',
            'mkv',
            'm4v',
          ],
        },
        { name: 'Dokumen PDF', extensions: ['pdf'] },
        { name: 'Gambar', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] },
        { name: 'Video', extensions: ['mp4', 'webm', 'mov', 'mkv', 'm4v'] },
      ],
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    const filePath = result.filePaths[0]
    const location = mediaPathRegistry.authorize(filePath)
    return {
      fileName: basename(filePath),
      location,
      mediaType: detectMediaType(filePath),
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.DIALOG_PICK_BACKGROUND,
    async (): Promise<PickedMediaResult | null> => {
      const parentWindow = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
      const result = await dialog.showOpenDialog(parentWindow, {
        title: 'Pilih Gambar atau Video Latar Belakang Output',
        properties: ['openFile'],
        filters: [
          {
            name: 'Gambar & Video',
            extensions: [...BACKGROUND_IMAGE_EXTENSIONS, ...BACKGROUND_VIDEO_EXTENSIONS],
          },
          { name: 'Video (banner bergerak)', extensions: BACKGROUND_VIDEO_EXTENSIONS },
          { name: 'Gambar', extensions: BACKGROUND_IMAGE_EXTENSIONS },
        ],
      })

      if (result.canceled || result.filePaths.length === 0) {
        return null
      }

      const filePath = result.filePaths[0]
      const mediaType = backgroundMediaType(filePath)
      if (!mediaType) return null
      await backgroundStore.save(filePath)
      return toPickedBackground(filePath, mediaType)
    },
  )

  ipcMain.handle(IPC_CHANNELS.MEDIA_AUTHORIZE_DROPPED, (_event, filePath: unknown) =>
    authorizeDroppedMaterial(filePath),
  )
  ipcMain.handle(IPC_CHANNELS.AUDIO_AUTHORIZE_DROPPED, (_event, filePath: unknown) =>
    authorizeDroppedAudio(filePath),
  )
  ipcMain.handle(IPC_CHANNELS.BACKGROUND_SET_DROPPED, (_event, filePath: unknown) =>
    setDroppedBackground(filePath, backgroundStore),
  )
  ipcMain.handle(IPC_CHANNELS.BACKGROUND_GET, () => backgroundStore.load())
  ipcMain.handle(IPC_CHANNELS.BACKGROUND_CLEAR, () => backgroundStore.clear())

  ipcMain.handle(IPC_CHANNELS.DIALOG_PICK_AUDIO, async (): Promise<PickedAudioResult | null> => {
    const parentWindow = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    const result = await dialog.showOpenDialog(parentWindow, {
      title: 'Pilih Musik Latar',
      properties: ['openFile'],
      filters: [{ name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'] }],
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    const filePath = result.filePaths[0]
    const location = mediaPathRegistry.authorize(filePath)
    return {
      fileName: basename(filePath),
      location,
    }
  })

  ipcMain.handle(IPC_CHANNELS.DIALOG_PICK_AUDIO_LIST, async (): Promise<PickedAudioResult[]> => {
    const parentWindow = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    const result = await dialog.showOpenDialog(parentWindow, {
      title: 'Tambah Lagu ke Playlist Musik Latar',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'] }],
    })

    if (result.canceled || result.filePaths.length === 0) {
      return []
    }

    return result.filePaths.map((filePath) => ({
      fileName: basename(filePath),
      location: mediaPathRegistry.authorize(filePath),
    }))
  })
}
