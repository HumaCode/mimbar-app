import { createWriteStream } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import {
  findDownloadedByTag,
  inferExtension,
  inferMediaType,
  parseDispositionFilename,
  sanitizeMediaName,
} from './media-file-utils'
import type { MediaLinkProgress, ResolvedMediaLinkResult } from './media-link-service'
import { mediaPathRegistry } from './media-protocol'

const LINK_FETCH_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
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

export async function downloadGoogleDriveFile(params: {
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

  let finalName: string
  let finalPath: string
  try {
    await pipeline(nodeStream, createWriteStream(tempPath))
    const detectedExt = await inferExtension(tempPath, rawName, contentType)
    const baseTitle = sanitizeMediaName(rawName.replace(/\.[^.]+$/, ''))
    finalName = `${baseTitle} [gdrive-${fileId}]${detectedExt}`
    finalPath = join(downloadsDir, finalName)
    await rename(tempPath, finalPath)
  } catch (error) {
    await rm(tempPath, { force: true }).catch(() => undefined)
    throw error
  }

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
