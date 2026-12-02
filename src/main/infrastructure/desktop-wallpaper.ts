import { execFile } from 'node:child_process'
import { readFile, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { promisify } from 'node:util'
import { app } from 'electron'

const execFileAsync = promisify(execFile)
const MAX_WALLPAPER_BYTES = 25 * 1024 * 1024

function detectImageMimeType(buffer: Buffer, filePath: string): string {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png'
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg'
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }
  if (buffer.length >= 2 && buffer[0] === 0x42 && buffer[1] === 0x4d) {
    return 'image/bmp'
  }
  if (buffer.length >= 6 && buffer.subarray(0, 6).toString('ascii').startsWith('GIF8')) {
    return 'image/gif'
  }

  const ext = extname(filePath).toLowerCase()
  if (ext === '.png') return 'image/png'
  if (ext === '.webp') return 'image/webp'
  if (ext === '.bmp') return 'image/bmp'
  if (ext === '.gif') return 'image/gif'
  return 'image/jpeg'
}

async function readWindowsRegistryWallpaperPath(): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync(
      'reg',
      ['query', 'HKCU\\Control Panel\\Desktop', '/v', 'WallPaper'],
      { windowsHide: true },
    )
    const match = stdout.match(/WallPaper\s+REG_SZ\s+(.+)/i)
    const candidate = match?.[1]?.trim()
    return candidate ? candidate : null
  } catch {
    return null
  }
}

async function tryReadWallpaperFile(filePath: string): Promise<string | null> {
  try {
    const fileStat = await stat(filePath)
    if (!fileStat.isFile() || fileStat.size === 0 || fileStat.size > MAX_WALLPAPER_BYTES) {
      return null
    }
    const buffer = await readFile(filePath)
    const mimeType = detectImageMimeType(buffer, filePath)
    return `data:${mimeType};base64,${buffer.toString('base64')}`
  } catch {
    return null
  }
}

export async function getDesktopWallpaperDataUrl(): Promise<string | null> {
  if (process.platform !== 'win32') {
    return null
  }

  const registryPath = await readWindowsRegistryWallpaperPath()
  if (registryPath) {
    const fromRegistry = await tryReadWallpaperFile(registryPath)
    if (fromRegistry) return fromRegistry
  }

  const transcodedPath = join(
    app.getPath('appData'),
    'Microsoft',
    'Windows',
    'Themes',
    'TranscodedWallpaper',
  )
  return tryReadWallpaperFile(transcodedPath)
}
