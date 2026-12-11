import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { downloadGoogleDriveFile } from './gdrive-downloader'
import { downloadViaTempDir, findDownloadedByTag, sanitizeMediaName } from './media-file-utils'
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
  /** URL yang sudah dinormalisasi (selalu diawali http/https). */
  url: string
  id?: string
  googleDocsKind?: 'presentation' | 'document' | 'spreadsheets'
}

export function detectLinkSource(rawUrl: string): DetectedLinkSource | null {
  const normalizedUrl = /^https?:\/\//i.test(rawUrl.trim())
    ? rawUrl.trim()
    : `https://${rawUrl.trim()}`

  const ytId = extractYouTubeVideoId(normalizedUrl)
  if (ytId) {
    return { kind: 'youtube', id: ytId, url: normalizedUrl }
  }

  try {
    const parsed = new URL(normalizedUrl)
    const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '')

    if (host === 'drive.google.com' || host === 'drive.usercontent.google.com') {
      const fileMatch = /\/file\/d\/([a-zA-Z0-9_-]+)/.exec(parsed.pathname)
      const id = fileMatch?.[1] ?? parsed.searchParams.get('id') ?? undefined
      if (id && /^[a-zA-Z0-9_-]+$/.test(id)) {
        return { kind: 'gdrive', id, url: normalizedUrl }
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
          url: normalizedUrl,
          googleDocsKind: docsMatch[1] as 'presentation' | 'document' | 'spreadsheets',
        }
      }
    }

    if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) {
      return { kind: 'tiktok', url: parsed.toString() }
    }

    if (host === 'instagram.com' || host.endsWith('.instagram.com')) {
      return { kind: 'instagram', url: parsed.toString() }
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
    url: detected.url,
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
  const safeBase = preferredTitle ? sanitizeMediaName(preferredTitle) : sourceLabel

  onProgress({ slotId, stage: 'downloading', percent: 1 })

  const downloaded = await downloadViaTempDir({
    downloadsDir,
    tag: uniqueTag,
    run: (tempDir) => runYtDlpVideo(join(tempDir, `${safeBase} [${uniqueTag}].%(ext)s`)),
  })

  return {
    fileName: downloaded.name,
    location: mediaPathRegistry.authorize(downloaded.fullPath),
    mediaType: 'video',
  }

  function runYtDlpVideo(outputTemplate: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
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
            '--',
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
            '--',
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
  }
}
