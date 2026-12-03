import { execFile, spawn } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { access, chmod, mkdir, readdir, rename } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'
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
  await mkdir(binDir, { recursive: true })
  const tempPath = `${localPath}.tmp`
  const downloadUrl =
    process.platform === 'win32'
      ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe'
      : 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp'

  const response = await fetch(downloadUrl)
  if (!response.ok || !response.body) {
    throw new Error(
      'Gagal mengunduh komponen pengunduh audio YouTube (yt-dlp). Periksa koneksi internet.',
    )
  }

  await pipeline(
    Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]),
    createWriteStream(tempPath),
  )
  await rename(tempPath, localPath)
  if (process.platform !== 'win32') {
    await chmod(localPath, 0o755)
  }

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
  await mkdir(binDir, { recursive: true })
  const tempPath = `${localPath}.tmp`
  const downloadUrl =
    process.platform === 'win32'
      ? 'https://github.com/eugeneware/ffmpeg-static/releases/latest/download/ffmpeg-win32-x64'
      : 'https://github.com/eugeneware/ffmpeg-static/releases/latest/download/ffmpeg-linux-x64'

  try {
    const response = await fetch(downloadUrl)
    if (!response.ok || !response.body) {
      return null
    }
    await pipeline(
      Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]),
      createWriteStream(tempPath),
    )
    await rename(tempPath, localPath)
    if (process.platform !== 'win32') {
      await chmod(localPath, 0o755)
    }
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
  const existingEntries = await readdir(downloadsDir, { withFileTypes: true })
  const existingFile = existingEntries.find(
    (entry) =>
      entry.isFile() && entry.name.includes(`[${videoId}]`) && !entry.name.endsWith('.part'),
  )
  if (existingFile) {
    const fullPath = join(downloadsDir, existingFile.name)
    return {
      videoId,
      fileName: existingFile.name,
      location: mediaPathRegistry.authorize(fullPath),
    }
  }

  let ytDlpPath = await resolveYtDlpExecutable(binDir, onProgress, videoId)
  const safeBase = sanitizeFileName(title)
  const outputTemplate = join(downloadsDir, `${safeBase} [${videoId}].%(ext)s`)
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`

  onProgress({ videoId, percent: 1, stage: 'downloading' })

  const runSpawn = (executablePath: string) =>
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

  try {
    await runSpawn(ytDlpPath)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (ytDlpPath === 'yt-dlp' || message.includes('Requested format is not available')) {
      ytDlpPath = await resolveYtDlpExecutable(binDir, onProgress, videoId, true)
      await runSpawn(ytDlpPath)
    } else {
      throw error
    }
  }

  const updatedEntries = await readdir(downloadsDir, { withFileTypes: true })
  const downloaded = updatedEntries.find(
    (entry) => entry.isFile() && entry.name.includes(`[${videoId}]`),
  )
  if (!downloaded) {
    throw new Error('File hasil unduhan tidak ditemukan.')
  }

  const fullPath = join(downloadsDir, downloaded.name)
  return {
    videoId,
    fileName: downloaded.name,
    location: mediaPathRegistry.authorize(fullPath),
  }
}
