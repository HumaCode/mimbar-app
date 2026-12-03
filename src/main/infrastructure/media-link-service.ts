import { spawn } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdir, open, readdir, rename } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { mediaPathRegistry } from './media-protocol'
import {
  extractYouTubeVideoId,
  fetchYouTubeTrackInfo,
  resolveFfmpegExecutable,
  resolveYtDlpExecutable,
} from './youtube-service'

export type LinkSourceKind = 'gdrive' | 'youtube' | 'tiktok' | 'instagram'

export interface MediaLinkProgress {
  slotId: string
  stage: 'preparing' | 'downloading'
  percent: number
}

export interface ResolvedMediaLinkResult {
  fileName: string
  location: string
  mediaType: 'video' | 'image' | 'pdf'
  isStreamingYouTube?: boolean
  videoId?: string
}

export interface DetectedLinkSource {
  kind: LinkSourceKind
  id?: string
  googleDocsKind?: 'presentation' | 'document' | 'spreadsheets'
}

export function detectLinkSource(rawUrl: string): DetectedLinkSource | null {
  const normalizedUrl = /^https?:\/\//i.test(rawUrl.trim())
    ? rawUrl.trim()
    : `https://${rawUrl.trim()}`

  const ytId = extractYouTubeVideoId(normalizedUrl)
  if (ytId) {
    return { kind: 'youtube', id: ytId }
  }

  try {
    const parsed = new URL(normalizedUrl)
    const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '')

    if (host === 'drive.google.com' || host === 'drive.usercontent.google.com') {
      const fileMatch = /\/file\/d\/([a-zA-Z0-9_-]+)/.exec(parsed.pathname)
      const id = fileMatch?.[1] ?? parsed.searchParams.get('id') ?? undefined
      if (id) {
        return { kind: 'gdrive', id }
      }
    }

    if (host === 'docs.google.com') {
      const docsMatch = /\/(presentation|document|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/.exec(
        parsed.pathname,
      )
      if (docsMatch?.[1] && docsMatch?.[2]) {
        return {
          kind: 'gdrive',
          id: docsMatch[2],
          googleDocsKind: docsMatch[1] as 'presentation' | 'document' | 'spreadsheets',
        }
      }
    }

    if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) {
      return { kind: 'tiktok' }
    }

    if (host === 'instagram.com' || host.endsWith('.instagram.com')) {
      return { kind: 'instagram' }
    }
  } catch {
    return null
  }

  return null
}

export async function resolveOrDownloadMediaLink(params: {
  slotId: string
  url: string
  downloadsDir: string
  binDir: string
  onProgress: (progress: MediaLinkProgress) => void
}): Promise<ResolvedMediaLinkResult> {
  const detected = detectLinkSource(params.url)
  if (!detected) {
    throw new Error(
      'Link tidak dikenali. Gunakan link Google Drive, YouTube, TikTok, atau Instagram.',
    )
  }

  if (detected.kind === 'youtube' && detected.id) {
    const watchUrl = `https://www.youtube.com/watch?v=${detected.id}`
    let title = `YouTube (${detected.id})`
    try {
      const info = await fetchYouTubeTrackInfo(watchUrl)
      if (info.title) {
        title = info.title
      }
    } catch {
      // Gunakan judul fallback jika metadata oEmbed gagal diambil
    }
    return {
      fileName: title,
      location: `youtube:${detected.id}`,
      mediaType: 'video',
      isStreamingYouTube: true,
      videoId: detected.id,
    }
  }

  if (detected.kind === 'gdrive' && detected.id) {
    return downloadGoogleDriveFile({
      slotId: params.slotId,
      fileId: detected.id,
      googleDocsKind: detected.googleDocsKind,
      downloadsDir: params.downloadsDir,
      onProgress: params.onProgress,
    })
  }

  return downloadSocialVideo({
    slotId: params.slotId,
    url: params.url.trim(),
    sourceLabel: detected.kind === 'tiktok' ? 'TikTok' : 'Instagram',
    downloadsDir: params.downloadsDir,
    binDir: params.binDir,
    onProgress: params.onProgress,
  })
}

export async function downloadYouTubeSlotVideo(params: {
  slotId: string
  videoId: string
  title: string
  downloadsDir: string
  binDir: string
  onProgress: (progress: MediaLinkProgress) => void
}): Promise<ResolvedMediaLinkResult> {
  const watchUrl = `https://www.youtube.com/watch?v=${params.videoId}`
  return downloadSocialVideo({
    slotId: params.slotId,
    url: watchUrl,
    sourceLabel: 'YouTube',
    fixedTag: `hd-${params.videoId}`,
    preferredTitle: params.title,
    downloadsDir: params.downloadsDir,
    binDir: params.binDir,
    onProgress: params.onProgress,
  })
}

async function downloadSocialVideo(params: {
  slotId: string
  url: string
  sourceLabel: string
  fixedTag?: string
  preferredTitle?: string
  downloadsDir: string
  binDir: string
  onProgress: (progress: MediaLinkProgress) => void
}): Promise<ResolvedMediaLinkResult> {
  const { slotId, url, sourceLabel, fixedTag, preferredTitle, downloadsDir, binDir, onProgress } =
    params
  await mkdir(downloadsDir, { recursive: true })

  if (fixedTag) {
    const existing = await findDownloadedByTag(downloadsDir, fixedTag)
    if (existing) {
      return {
        fileName: existing.name,
        location: mediaPathRegistry.authorize(existing.fullPath),
        mediaType: 'video',
      }
    }
  }

  const ytDlpPath = await resolveYtDlpExecutable(
    binDir,
    (p) => {
      onProgress({ slotId, stage: p.stage, percent: p.percent })
    },
    fixedTag ?? slotId,
  )
  const ffmpegPath = await resolveFfmpegExecutable(
    binDir,
    (p) => {
      onProgress({ slotId, stage: p.stage, percent: p.percent })
    },
    fixedTag ?? slotId,
  )

  const uniqueTag = fixedTag ?? `${sourceLabel.toLowerCase()}-${Date.now()}`
  const safeBase = preferredTitle ? sanitizeName(preferredTitle) : sourceLabel
  const outputTemplate = join(downloadsDir, `${safeBase} [${uniqueTag}].%(ext)s`)

  onProgress({ slotId, stage: 'downloading', percent: 1 })

  await new Promise<void>((resolve, reject) => {
    const args = ffmpegPath
      ? [
          '--ffmpeg-location',
          ffmpegPath,
          '-f',
          'bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]/best',
          '--merge-output-format',
          'mp4',
          '--no-playlist',
          '--no-warnings',
          '--newline',
          '--no-part',
          '--user-agent',
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          '-o',
          outputTemplate,
          url,
        ]
      : [
          '-f',
          'best[ext=mp4][acodec!=none][vcodec!=none]/best[acodec!=none][vcodec!=none]/18/best',
          '--no-playlist',
          '--no-warnings',
          '--newline',
          '--no-part',
          '--user-agent',
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          ...(sourceLabel === 'YouTube'
            ? ['--extractor-args', 'youtube:player_client=android,web']
            : []),
          '-o',
          outputTemplate,
          url,
        ]
    const child = spawn(ytDlpPath, args, { windowsHide: true })

    let stderrText = ''
    child.stdout.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf-8')
      const match = /\[download\]\s+(\d+(?:\.\d+)?)%/.exec(text)
      if (match) {
        const pct = Math.min(99, Math.max(1, Math.round(Number.parseFloat(match[1]))))
        onProgress({ slotId, stage: 'downloading', percent: pct })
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
          new Error(
            stderrText.trim().split('\n').pop() ||
              `Gagal mengunduh video dari ${sourceLabel}. Pastikan link bersifat publik.`,
          ),
        )
      }
    })
  })

  const downloaded = await findDownloadedByTag(downloadsDir, uniqueTag)
  if (!downloaded) {
    throw new Error(`File video ${sourceLabel} tidak ditemukan setelah diunduh.`)
  }

  return {
    fileName: downloaded.name,
    location: mediaPathRegistry.authorize(downloaded.fullPath),
    mediaType: 'video',
  }
}

const LINK_FETCH_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
}

async function downloadGoogleDriveFile(params: {
  slotId: string
  fileId: string
  googleDocsKind?: 'presentation' | 'document' | 'spreadsheets'
  downloadsDir: string
  onProgress: (progress: MediaLinkProgress) => void
}): Promise<ResolvedMediaLinkResult> {
  const { slotId, fileId, googleDocsKind, downloadsDir, onProgress } = params
  await mkdir(downloadsDir, { recursive: true })

  const existing = await findDownloadedByTag(downloadsDir, `gdrive-${fileId}`)
  if (existing) {
    const mediaType = await inferMediaType(existing.fullPath, existing.name, '')
    if (mediaType) {
      return {
        fileName: existing.name,
        location: mediaPathRegistry.authorize(existing.fullPath),
        mediaType,
      }
    }
  }

  onProgress({ slotId, stage: 'preparing', percent: 0 })

  const initialUrl = googleDocsKind
    ? `https://docs.google.com/${googleDocsKind}/d/${encodeURIComponent(fileId)}/export?format=pdf`
    : `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`
  let response = await fetch(initialUrl, { redirect: 'follow', headers: LINK_FETCH_HEADERS })
  if (!response.ok) {
    throw new Error(
      'Gagal mengakses file Google Drive. Pastikan akses file disetel ke "Siapa saja yang memiliki link".',
    )
  }

  const initialType = response.headers.get('content-type') ?? ''
  if (initialType.includes('text/html')) {
    const html = await response.text()
    const confirmUrl =
      extractGoogleDriveConfirmUrl(html, fileId) ??
      (googleDocsKind
        ? null
        : `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`)
    if (!confirmUrl) {
      throw new Error(
        'File Google Drive tidak dapat diunduh langsung. Pastikan file dibagikan publik (Anyone with the link).',
      )
    }
    response = await fetch(confirmUrl, { redirect: 'follow', headers: LINK_FETCH_HEADERS })
    if (!response.ok || (response.headers.get('content-type') ?? '').includes('text/html')) {
      throw new Error('Gagal mengunduh file dari Google Drive. Periksa izin akses link.')
    }
  }

  if (!response.body) {
    throw new Error('Respons unduhan Google Drive kosong.')
  }

  const contentDisposition = response.headers.get('content-disposition') ?? ''
  const contentType = response.headers.get('content-type') ?? ''
  const rawName = parseDispositionFilename(contentDisposition) ?? `gdrive-${fileId}`
  const totalBytes = Number.parseInt(response.headers.get('content-length') ?? '0', 10) || 0

  const tempPath = join(downloadsDir, `.tmp-${fileId}-${Date.now()}`)
  let received = 0
  const nodeStream = Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0])
  nodeStream.on('data', (chunk: Buffer) => {
    received += chunk.length
    if (totalBytes > 0) {
      const pct = Math.min(99, Math.max(1, Math.round((received / totalBytes) * 100)))
      onProgress({ slotId, stage: 'downloading', percent: pct })
    }
  })

  await pipeline(nodeStream, createWriteStream(tempPath))

  const detectedExt = await inferExtension(tempPath, rawName, contentType)
  const baseTitle = sanitizeName(rawName.replace(/\.[^.]+$/, ''))
  const finalName = `${baseTitle} [gdrive-${fileId}]${detectedExt}`
  const finalPath = join(downloadsDir, finalName)
  await rename(tempPath, finalPath)

  const mediaType = await inferMediaType(finalPath, finalName, contentType)
  if (!mediaType) {
    throw new Error('Format file Google Drive tidak didukung (hanya PDF, gambar, atau video).')
  }

  return {
    fileName: finalName,
    location: mediaPathRegistry.authorize(finalPath),
    mediaType,
  }
}

function extractGoogleDriveConfirmUrl(html: string, fileId: string): string | null {
  const actionMatch =
    /action=['"](https:\/\/(?:drive\.usercontent\.google\.com|drive\.google\.com)\/(?:download|uc)[^'"]*)['"]/i.exec(
      html,
    )
  const uuidMatch = /name=['"]uuid['"]\s+value=['"]([^'"]+)['"]/i.exec(html)
  const confirmMatch =
    /name=['"]confirm['"]\s+value=['"]([^'"]+)['"]/i.exec(html) ??
    /confirm=([0-9A-Za-z_-]+)/.exec(html)

  if (actionMatch?.[1]) {
    const url = new URL(actionMatch[1].replaceAll('&amp;', '&'))
    url.searchParams.set('id', fileId)
    url.searchParams.set('export', 'download')
    url.searchParams.set('confirm', confirmMatch?.[1] ?? 't')
    if (uuidMatch?.[1]) url.searchParams.set('uuid', uuidMatch[1])
    return url.toString()
  }

  if (confirmMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&confirm=${encodeURIComponent(confirmMatch[1])}&id=${encodeURIComponent(fileId)}`
  }

  return null
}

function parseDispositionFilename(header: string): string | null {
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

async function findDownloadedByTag(
  dir: string,
  tag: string,
): Promise<{ name: string; fullPath: string } | null> {
  const entries = await readdir(dir, { withFileTypes: true })
  const match = entries.find(
    (entry) =>
      entry.isFile() &&
      entry.name.includes(`[${tag}]`) &&
      !entry.name.startsWith('.tmp-') &&
      !entry.name.endsWith('.part'),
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

async function inferExtension(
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

async function inferMediaType(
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

function sanitizeName(name: string): string {
  const cleaned = name
    .replaceAll(/[<>:"/\\|?*]/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
  return cleaned || 'media-mimbar'
}
