import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { protocol } from 'electron'

const MEDIA_SCHEME = 'media'
const MEDIA_HOST = 'local'

const MIME_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.m4v': 'video/x-m4v',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
}

export class MediaPathRegistry {
  private readonly allowedPaths = new Set<string>()

  authorize(filePath: string): string {
    const normalized = resolve(filePath)
    this.allowedPaths.add(normalized)
    return toMediaUrl(normalized)
  }

  isAuthorized(filePath: string): boolean {
    return this.allowedPaths.has(resolve(filePath))
  }
}

export const mediaPathRegistry = new MediaPathRegistry()

export function toMediaUrl(filePath: string): string {
  const url = new URL(`${MEDIA_SCHEME}://${MEDIA_HOST}/file`)
  url.searchParams.set('path', resolve(filePath))
  return url.toString()
}

export function fromMediaUrl(requestUrl: string): string | null {
  try {
    const parsed = new URL(requestUrl)
    if (parsed.protocol !== `${MEDIA_SCHEME}:` || parsed.hostname !== MEDIA_HOST) {
      return null
    }
    const targetPath = parsed.searchParams.get('path')
    return targetPath ? resolve(targetPath) : null
  } catch {
    return null
  }
}

export function getMimeType(filePath: string): string {
  return MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream'
}

export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: MEDIA_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true,
        corsEnabled: true,
      },
    },
  ])
}

export function registerMediaProtocolHandler(
  registry: MediaPathRegistry = mediaPathRegistry,
): void {
  protocol.handle(MEDIA_SCHEME, async (request) => {
    const filePath = fromMediaUrl(request.url)
    if (!filePath || !registry.isAuthorized(filePath)) {
      return new Response('Akses file tidak diizinkan', { status: 403 })
    }

    try {
      const fileStat = await stat(filePath)
      if (!fileStat.isFile()) {
        return new Response('File tidak ditemukan', { status: 404 })
      }

      const totalSize = fileStat.size
      const contentType = getMimeType(filePath)
      const baseHeaders = {
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Range, Content-Length',
      }

      if (request.method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            ...baseHeaders,
            'Content-Length': String(totalSize),
          },
        })
      }

      const rangeHeader = request.headers.get('range')

      if (rangeHeader) {
        const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader.trim())
        if (!match) {
          return new Response('Range tidak valid', {
            status: 416,
            headers: { 'Content-Range': `bytes */${totalSize}` },
          })
        }

        const start = Number.parseInt(match[1], 10)
        const end = match[2]
          ? Math.min(Number.parseInt(match[2], 10), totalSize - 1)
          : totalSize - 1

        if (start >= totalSize || start > end) {
          return new Response('Range di luar batas', {
            status: 416,
            headers: { 'Content-Range': `bytes */${totalSize}` },
          })
        }

        const stream = Readable.toWeb(createReadStream(filePath, { start, end })) as ReadableStream
        return new Response(stream, {
          status: 206,
          headers: {
            ...baseHeaders,
            'Content-Length': String(end - start + 1),
            'Content-Range': `bytes ${start}-${end}/${totalSize}`,
          },
        })
      }

      const stream = Readable.toWeb(createReadStream(filePath)) as ReadableStream
      return new Response(stream, {
        status: 200,
        headers: {
          ...baseHeaders,
          'Content-Length': String(totalSize),
        },
      })
    } catch {
      return new Response('Gagal membaca file media', { status: 404 })
    }
  })
}
