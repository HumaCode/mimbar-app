import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { extname, join, relative, resolve } from 'node:path'

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

export interface InternalRendererServer {
  url: string
  close: () => Promise<void>
}

function listenOnPort(server: Server, port: number): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const onError = (error: Error) => {
      server.off('listening', onListening)
      reject(error)
    }
    const onListening = () => {
      server.off('error', onError)
      const address = server.address()
      if (!address || typeof address === 'string') {
        reject(new Error('Gagal membaca port server renderer internal.'))
        return
      }
      resolvePort(address.port)
    }
    server.once('error', onError)
    server.once('listening', onListening)
    server.listen(port, '127.0.0.1')
  })
}

export async function startRendererServer(
  rendererDir: string,
  preferredPort = 14120,
): Promise<InternalRendererServer> {
  const rootDir = resolve(rendererDir)

  const server = createServer(async (req, res) => {
    try {
      const requestUrl = new URL(req.url ?? '/', 'http://127.0.0.1')
      const pathname = decodeURIComponent(requestUrl.pathname)
      const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
      const targetPath = resolve(rootDir, relativePath)
      const rel = relative(rootDir, targetPath)

      if (rel.startsWith('..') || rel.includes(':\\') || rel === '') {
        res.statusCode = 403
        res.end('Akses ditolak')
        return
      }

      const fileStat = await stat(targetPath).catch(() => null)
      const finalPath = fileStat?.isFile() ? targetPath : join(rootDir, 'index.html')
      const ext = extname(finalPath).toLowerCase()

      res.statusCode = 200
      res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream')
      res.setHeader('Cache-Control', 'no-cache')
      createReadStream(finalPath).pipe(res)
    } catch {
      res.statusCode = 500
      res.end('Kesalahan server internal')
    }
  })

  let boundPort: number
  try {
    boundPort = await listenOnPort(server, preferredPort)
  } catch {
    boundPort = await listenOnPort(server, 0)
  }

  return {
    url: `http://127.0.0.1:${boundPort}`,
    close: () =>
      new Promise<void>((resolveClose) => {
        server.close(() => resolveClose())
      }),
  }
}

