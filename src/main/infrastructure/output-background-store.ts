import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, extname } from 'node:path'
import type { PickedMediaResult } from '@shared/ipc-contract'
import { mediaPathRegistry } from './media-protocol'

export const BACKGROUND_IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp']
export const BACKGROUND_VIDEO_EXTENSIONS = ['mp4', 'webm', 'mov', 'm4v']

export function backgroundMediaType(filePath: string): 'image' | 'video' | null {
  const ext = extname(filePath).slice(1).toLowerCase()
  if (BACKGROUND_IMAGE_EXTENSIONS.includes(ext)) return 'image'
  if (BACKGROUND_VIDEO_EXTENSIONS.includes(ext)) return 'video'
  return null
}

/**
 * Menyimpan pilihan latar output (gambar atau video) di proses main, agar path file
 * dapat diizinkan ulang untuk protokol media:// setiap kali aplikasi dibuka.
 */
export class OutputBackgroundStore {
  constructor(private readonly settingsFile: string) {}

  async save(filePath: string): Promise<void> {
    await mkdir(dirname(this.settingsFile), { recursive: true })
    await writeFile(this.settingsFile, JSON.stringify({ path: filePath }), 'utf-8')
  }

  async clear(): Promise<void> {
    await rm(this.settingsFile, { force: true })
  }

  /** Latar tersimpan yang filenya masih ada, sudah diizinkan untuk media://. */
  async load(): Promise<PickedMediaResult | null> {
    let filePath: unknown
    try {
      filePath = (JSON.parse(await readFile(this.settingsFile, 'utf-8')) as { path?: unknown }).path
    } catch {
      return null
    }
    if (typeof filePath !== 'string') return null
    const mediaType = backgroundMediaType(filePath)
    if (!mediaType) return null
    const info = await stat(filePath).catch(() => null)
    if (!info?.isFile()) return null
    return toPickedBackground(filePath, mediaType)
  }
}

export function toPickedBackground(
  filePath: string,
  mediaType: 'image' | 'video',
): PickedMediaResult {
  return {
    fileName: filePath.split(/[\\/]/).pop() ?? filePath,
    location: mediaPathRegistry.authorize(filePath),
    mediaType,
  }
}
