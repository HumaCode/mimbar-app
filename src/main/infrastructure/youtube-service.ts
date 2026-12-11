import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { access, chmod, mkdir, rename, rm } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'
import { downloadViaTempDir, findDownloadedByTag } from './media-file-utils'
import { mediaPathRegistry } from './media-protocol'

const execFileAsync = promisify(execFile)

export interface YouTubeDownloadProgress {
  videoId: string
  percent: number
  stage: 'preparing' | 'downloading'
}

export interface YouTubeDownloadResult {
  videoId: string
  fileName: string
  location: string
}

export function extractYouTubeVideoId(rawInput: string): string | null {
  const trimmed = rawInput.trim()
  if (!trimmed) return null

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed
  }

  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '')

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
    }

    if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v')
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) {
        return v
      }

      const parts = parsed.pathname.split('/').filter(Boolean)
      if (
        parts.length >= 2 &&
        (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live')
      ) {
        const candidate = parts[1]
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null
      }
    }
  } catch {
    return null
  }

  return null
}

export async function fetchYouTubeTrackInfo(
  rawUrl: string,
): Promise<{ videoId: string; title: string }> {
  const videoId = extractYouTubeVideoId(rawUrl)
  if (!videoId) {
    throw new Error('Link YouTube tidak valid. Contoh: https://www.youtube.com/watch?v=...')
  }

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6000)
    const response = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      { signal: controller.signal },
    )
    clearTimeout(timer)
    if (response.ok) {
      const data = (await response.json()) as { title?: unknown }
      if (typeof data.title === 'string' && data.title.trim()) {
        return { videoId, title: data.title.trim() }
      }
    }
  } catch {
    // Fallback ke ID video jika oEmbed tidak terjangkau
  }

  return { videoId, title: `YouTube (${videoId})` }
}

const inflightDownloads = new Map<string, Promise<YouTubeDownloadResult>>()
const inflightBinaries = new Map<string, Promise<void>>()

/**
 * ffmpeg dipatok ke rilis tertentu karena ffmpeg-static tidak menerbitkan file checksum;
 * digest diambil dari metadata aset rilis GitHub `b6.1.1`.
 */
const FFMPEG_RELEASE = 'b6.1.1'
const FFMPEG_SHA256: Record<string, string> = {
  'ffmpeg-win32-x64': '04e1307997530f9cf2fe35cba2ca7e8875ca91da02f89d6c7243df819c94ad00',
  'ffmpeg-linux-x64': 'e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99',
}

export class BinaryChecksumError extends Error {
  constructor(fileName: string) {
    super(
      `Verifikasi keamanan ${fileName} gagal (checksum tidak cocok). File dibuang; coba lagi nanti.`,
    )
    this.name = 'BinaryChecksumError'
  }
}

export async function sha256File(filePath: string): Promise<string> {
  const hash = createHash('sha256')
  await pipeline(createReadStream(filePath), hash)
  return hash.digest('hex')
}

/** Mengambil digest sebuah file dari isi `SHA2-256SUMS` (format: `<hex>  <nama>`). */
export function parseSha256Sums(text: string, fileName: string): string | null {
  for (const line of text.split(/\r?\n/)) {
    const match = /^([a-f0-9]{64})\s+\*?(.+)$/i.exec(line.trim())
    if (match && match[2].trim() === fileName) return match[1].toLowerCase()
  }
  return null
}

/**
 * Mengunduh biner ke `localPath` dengan aman saat dipanggil paralel: satu unduhan per path,
 * file sementara unik, checksum SHA-256 diverifikasi sebelum dipasang, dan sisa file
 * dibersihkan bila gagal.
 */
export function downloadBinaryOnce(
  localPath: string,
  downloadUrl: string,
  failMessage: string,
  expectedSha256: () => Promise<string>,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const existing = inflightBinaries.get(localPath)
  if (existing) return existing
  const task = (async () => {
    await mkdir(dirname(localPath), { recursive: true })
    const tempPath = `${localPath}.${process.pid}-${Date.now()}.tmp`
    try {
      const [expected, response] = await Promise.all([expectedSha256(), fetchImpl(downloadUrl)])
      if (!response.ok || !response.body) {
        throw new Error(failMessage)
      }
      await pipeline(
        Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]),
        createWriteStream(tempPath),
      )
      if ((await sha256File(tempPath)) !== expected.toLowerCase()) {
        throw new BinaryChecksumError(basename(localPath))
      }
      if (process.platform !== 'win32') {
        await chmod(tempPath, 0o755)
      }
      await rename(tempPath, localPath)
    } finally {
      await rm(tempPath, { force: true }).catch(() => undefined)
    }
  })().finally(() => inflightBinaries.delete(localPath))
  inflightBinaries.set(localPath, task)
  return task
}

/** Digest resmi yt-dlp diambil dari `SHA2-256SUMS` pada rilis yang sama. */
export function ytDlpChecksumLoader(
  assetName: string,
  fetchImpl: typeof fetch = fetch,
): () => Promise<string> {
  return async () => {
    const response = await fetchImpl(
      'https://github.com/yt-dlp/yt-dlp/releases/latest/download/SHA2-256SUMS',
    )
    if (!response.ok) throw new Error('Gagal mengambil checksum yt-dlp. Periksa koneksi internet.')
    const digest = parseSha256Sums(await response.text(), assetName)
    if (!digest) throw new Error(`Checksum untuk ${assetName} tidak ditemukan.`)
    return digest
  }
}

export async function resolveYtDlpExecutable(
  binDir: string,
  onProgress: (progress: YouTubeDownloadProgress) => void,
  videoId: string,
  forceDownloadLatest = false,
): Promise<string> {
  const fileName = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
  const localPath = join(binDir, fileName)

  if (!forceDownloadLatest) {
    try {
      await access(localPath)
      return localPath
    } catch {
      // Lanjut cek yt-dlp sistem jika biner lokal belum ada
    }

    try {
      await execFileAsync('yt-dlp', ['--version'], { windowsHide: true })
      return 'yt-dlp'
    } catch {
      // Unduh yt-dlp resmi jika belum tersedia
    }
  }

  onProgress({ videoId, percent: 0, stage: 'preparing' })
  const assetName = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
  await downloadBinaryOnce(
    localPath,
    `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${assetName}`,
    'Gagal mengunduh komponen pengunduh audio YouTube (yt-dlp). Periksa koneksi internet.',
    ytDlpChecksumLoader(assetName),
  )
  return localPath
}

export async function resolveFfmpegExecutable(
  binDir: string,
  onProgress: (progress: YouTubeDownloadProgress) => void,
  videoId: string,
): Promise<string | null> {
  try {
    await execFileAsync('ffmpeg', ['-version'], { windowsHide: true })
    return 'ffmpeg'
  } catch {
    // Lanjut cek biner lokal di userData/bin
  }

  const fileName = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'
  const localPath = join(binDir, fileName)
  try {
    await access(localPath)
    return localPath
  } catch {
    // Unduh ffmpeg statis resmi secara streaming (non-blocking)
  }

  onProgress({ videoId, percent: 0, stage: 'preparing' })
  const assetName = process.platform === 'win32' ? 'ffmpeg-win32-x64' : 'ffmpeg-linux-x64'
  const downloadUrl = `https://github.com/eugeneware/ffmpeg-static/releases/download/${FFMPEG_RELEASE}/${assetName}`

  try {
    await downloadBinaryOnce(localPath, downloadUrl, 'Gagal mengunduh ffmpeg.', async () => {
      const digest = FFMPEG_SHA256[assetName]
      if (!digest) throw new Error(`Checksum ffmpeg untuk ${assetName} belum tersedia.`)
      return digest
    })
    return localPath
  } catch {
    return null
  }
}

function sanitizeFileName(name: string): string {
  const cleaned = name
    .replaceAll(/[<>:"/\\|?*]/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
  return cleaned || 'youtube-audio'
}

export function downloadYouTubeAudio(params: {
  videoId: string
  title: string
  downloadsDir: string
  binDir: string
  onProgress: (progress: YouTubeDownloadProgress) => void
}): Promise<YouTubeDownloadResult> {
  const existing = inflightDownloads.get(params.videoId)
  if (existing) {
    return existing
  }

  const task = runYouTubeDownload(params).finally(() => {
    inflightDownloads.delete(params.videoId)
  })
  inflightDownloads.set(params.videoId, task)
  return task
}

async function runYouTubeDownload(params: {
  videoId: string
  title: string
  downloadsDir: string
  binDir: string
  onProgress: (progress: YouTubeDownloadProgress) => void
}): Promise<YouTubeDownloadResult> {
  const { videoId, title, downloadsDir, binDir, onProgress } = params
  await mkdir(downloadsDir, { recursive: true })

  // Jika file offline untuk videoId ini sudah ada, langsung pakai
  const existingFile = await findDownloadedByTag(downloadsDir, videoId)
  if (existingFile) {
    return {
      videoId,
      fileName: existingFile.name,
      location: mediaPathRegistry.authorize(existingFile.fullPath),
    }
  }

  let ytDlpPath = await resolveYtDlpExecutable(binDir, onProgress, videoId)
  const safeBase = sanitizeFileName(title)
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`

  onProgress({ videoId, percent: 1, stage: 'downloading' })

  const runSpawn = (executablePath: string, outputTemplate: string) =>
    new Promise<void>((resolve, reject) => {
      const child = spawn(
        executablePath,
        [
          '-f',
          'bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio/best[acodec!=none]/18/best',
          '--extractor-args',
          'youtube:player_client=android,web',
          '--user-agent',
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          '--no-playlist',
          '--no-warnings',
          '--newline',
          '--no-part',
          '-o',
          outputTemplate,
          '--',
          watchUrl,
        ],
        { windowsHide: true },
      )

      let stderrText = ''
      child.stdout.on('data', (chunk: Buffer) => {
        const text = chunk.toString('utf-8')
        const match = /\[download\]\s+(\d+(?:\.\d+)?)%/.exec(text)
        if (match) {
          const pct = Math.min(99, Math.max(1, Math.round(Number.parseFloat(match[1]))))
          onProgress({ videoId, percent: pct, stage: 'downloading' })
        }
      })

      child.stderr.on('data', (chunk: Buffer) => {
        stderrText += chunk.toString('utf-8')
      })

      child.on('error', (error) => reject(error))
      child.on('close', (code) => {
        if (code === 0) {
          resolve()
        } else {
          reject(
            new Error(stderrText.trim().split('\n').pop() || 'Gagal mengunduh audio dari YouTube.'),
          )
        }
      })
    })

  const downloaded = await downloadViaTempDir({
    downloadsDir,
    tag: videoId,
    run: async (tempDir, resetTempDir) => {
      const outputTemplate = join(tempDir, `${safeBase} [${videoId}].%(ext)s`)
      try {
        await runSpawn(ytDlpPath, outputTemplate)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (ytDlpPath === 'yt-dlp' || message.includes('Requested format is not available')) {
          ytDlpPath = await resolveYtDlpExecutable(binDir, onProgress, videoId, true)
          // Buang sisa percobaan pertama agar yt-dlp tidak menganggapnya "sudah diunduh".
          await resetTempDir()
          await runSpawn(ytDlpPath, outputTemplate)
        } else {
          throw error
        }
      }
    },
  })

  return {
    videoId,
    fileName: downloaded.name,
    location: mediaPathRegistry.authorize(downloaded.fullPath),
  }
}
