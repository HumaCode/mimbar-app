import { execFile } from 'node:child_process'
import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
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

function normalizeWallpaperFilePath(rawValue: string): string | null {
  const cleaned = rawValue.trim().replace(/^['"]|['"]$/g, '')
  if (!cleaned) return null
  if (cleaned.startsWith('file://')) {
    try {
      return fileURLToPath(cleaned)
    } catch {
      return null
    }
  }
  return cleaned
}

async function tryExecFile(cmd: string, args: string[]): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync(cmd, args, { windowsHide: true, timeout: 3000 })
    return stdout.trim() || null
  } catch {
    return null
  }
}

async function readLinuxWallpaperPath(): Promise<string | null> {
  const gsettingsQueries: Array<[string, string]> = [
    ['org.gnome.desktop.background', 'picture-uri-dark'],
    ['org.gnome.desktop.background', 'picture-uri'],
    ['org.cinnamon.desktop.background', 'picture-uri'],
    ['org.mate.background', 'picture-filename'],
  ]

  for (const [schema, key] of gsettingsQueries) {
    const raw = await tryExecFile('gsettings', ['get', schema, key])
    if (!raw || raw === "''" || raw === '""') continue
    const normalized = normalizeWallpaperFilePath(raw)
    if (normalized) {
      const loaded = await tryReadWallpaperFile(normalized)
      if (loaded) return normalized
    }
  }

  const xfconfOut = await tryExecFile('xfconf-query', ['-c', 'xfce4-desktop', '-l', '-v'])
  if (xfconfOut) {
    for (const line of xfconfOut.split('\n')) {
      if (!line.includes('last-image')) continue
      const match = /\s+(\/.+)$/.exec(line)
      const candidate = match?.[1] ? normalizeWallpaperFilePath(match[1]) : null
      if (candidate) return candidate
    }
  }

  try {
    const kdeConfig = await readFile(
      join(homedir(), '.config', 'plasma-org.kde.plasma.desktop-appletsrc'),
      'utf-8',
    )
    const kdeMatch = /^Image=(.+)$/m.exec(kdeConfig)
    if (kdeMatch?.[1]) {
      return normalizeWallpaperFilePath(kdeMatch[1])
    }
  } catch {
    // Abaikan jika bukan KDE Plasma
  }

  return null
}

export async function getDesktopWallpaperDataUrl(): Promise<string | null> {
  if (process.platform === 'linux') {
    const linuxPath = await readLinuxWallpaperPath()
    return linuxPath ? tryReadWallpaperFile(linuxPath) : null
  }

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
