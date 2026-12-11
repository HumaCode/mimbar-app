import { randomBytes } from 'node:crypto'
import { mkdir, open, readdir, rename, rm, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'

/** File sisa yt-dlp yang belum jadi: .part, .ytdl, atau potongan format sebelum merge (.f137.mp4). */
function isIncompleteDownloadName(name: string): boolean {
  return /\.(part|ytdl|temp)$/i.test(name) || /\.f\d+\.[a-z0-9]+$/i.test(name)
}

/**
 * Menjalankan unduhan di folder sementara, lalu memindahkan file jadi ke `downloadsDir`.
 * File setengah jadi tidak pernah muncul di `downloadsDir`, dan folder sementara selalu dibersihkan,
 * sehingga unduhan yang terputus tidak akan dipakai ulang sebagai cache.
 */
export async function downloadViaTempDir(params: {
  downloadsDir: string
  tag: string
  run: (tempDir: string, resetTempDir: () => Promise<void>) => Promise<void>
}): Promise<{ name: string; fullPath: string }> {
  const { downloadsDir, tag, run } = params
  const tempDir = join(downloadsDir, `.tmp-${Date.now()}-${randomBytes(4).toString('hex')}`)
  const resetTempDir = async () => {
    await rm(tempDir, { recursive: true, force: true })
    await mkdir(tempDir, { recursive: true })
  }
  await resetTempDir()
  try {
    await run(tempDir, resetTempDir)
    const entries = await readdir(tempDir, { withFileTypes: true })
    const done = entries.find(
      (entry) =>
        entry.isFile() && entry.name.includes(`[${tag}]`) && !isIncompleteDownloadName(entry.name),
    )
    if (!done) {
      throw new Error('File hasil unduhan tidak ditemukan.')
    }
    const finalPath = join(downloadsDir, done.name)
    try {
      await rename(join(tempDir, done.name), finalPath)
    } catch (error) {
      // File yang sama mungkin sudah dipindahkan oleh unduhan paralel (dan sedang diputar).
      const existing = await stat(finalPath).catch(() => null)
      if (!existing?.isFile()) throw error
    }
    return { name: done.name, fullPath: finalPath }
  } finally {
    await rm(tempDir, { recursive: true, force: true }).catch(() => undefined)
  }
}

export function parseDispositionFilename(header: string): string | null {
  const utf8Match = /filename\*=UTF-8''([^;\n]+)/i.exec(header)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim())
    } catch {
      // Lanjut fallback ASCII
    }
  }
  const plainMatch = /filename="?([^";\n]+)"?/i.exec(header)
  return plainMatch?.[1]?.trim() ?? null
}

export async function findDownloadedByTag(
  dir: string,
  tag: string,
): Promise<{ name: string; fullPath: string } | null> {
  const entries = await readdir(dir, { withFileTypes: true })
  const match = entries.find(
    (entry) =>
      entry.isFile() &&
      entry.name.includes(`[${tag}]`) &&
      !entry.name.startsWith('.tmp-') &&
      !isIncompleteDownloadName(entry.name),
  )
  return match ? { name: match.name, fullPath: join(dir, match.name) } : null
}

async function readMagicHeader(filePath: string): Promise<Buffer> {
  const handle = await open(filePath, 'r')
  try {
    const buf = Buffer.alloc(16)
    const { bytesRead } = await handle.read(buf, 0, 16, 0)
    return buf.subarray(0, bytesRead)
  } finally {
    await handle.close()
  }
}

export async function inferExtension(
  filePath: string,
  rawName: string,
  contentType: string,
): Promise<string> {
  const existingExt = extname(rawName).toLowerCase()
  if (existingExt) return existingExt

  const header = await readMagicHeader(filePath)
  if (header.subarray(0, 4).toString('ascii') === '%PDF') return '.pdf'
  if (header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47) {
    return '.png'
  }
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return '.jpg'
  if (
    header.subarray(0, 4).toString('ascii') === 'RIFF' &&
    header.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp'
  }
  if (header.subarray(4, 8).toString('ascii') === 'ftyp') return '.mp4'

  if (contentType.includes('pdf')) return '.pdf'
  if (contentType.includes('png')) return '.png'
  if (contentType.includes('jpeg')) return '.jpg'
  if (contentType.includes('webp')) return '.webp'
  if (contentType.includes('video/')) return '.mp4'
  return ''
}

export async function inferMediaType(
  filePath: string,
  fileName: string,
  contentType: string,
): Promise<'pdf' | 'image' | 'video' | null> {
  const ext = extname(fileName).toLowerCase()
  if (ext === '.pdf' || contentType.includes('pdf')) return 'pdf'
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.svg'].includes(ext)) return 'image'
  if (['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v'].includes(ext)) return 'video'
  if (contentType.startsWith('image/')) return 'image'
  if (contentType.startsWith('video/')) return 'video'

  const header = await readMagicHeader(filePath)
  if (header.subarray(0, 4).toString('ascii') === '%PDF') return 'pdf'
  if (header.subarray(4, 8).toString('ascii') === 'ftyp') return 'video'
  return null
}

export function sanitizeMediaName(name: string): string {
  const cleaned = name
    .replaceAll(/[<>:"/\\|?*]/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
  return cleaned || 'media-mimbar'
}
