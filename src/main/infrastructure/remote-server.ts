import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { Duplex } from 'node:stream'
import { networkInterfaces } from 'node:os'
import type { RemoteCommand, RemoteServerStatus } from '@shared/ipc-contract'
import { parseRemoteCommand } from './remote-command-schema'
import { REMOTE_HTML } from './remote-page'

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
/** Batas payload satu frame dari klien; perintah remote hanya beberapa ratus byte. */
export const MAX_CLIENT_FRAME_PAYLOAD = 64 * 1024

export class WsFrameTooLargeError extends Error {
  constructor(readonly payloadLength: number) {
    super(`Frame WebSocket terlalu besar: ${payloadLength} byte`)
  }
}

export class RemoteControlServer {
  private server: Server | null = null
  private port = 4120
  private readonly clients = new Set<Duplex>()
  private lastState: unknown = null
  private onCommand: ((command: RemoteCommand) => void) | null = null
  private token = ''

  /** Token akses sesi saat ini; dibuat ulang setiap server dinyalakan. */
  getToken(): string {
    return this.token
  }

  setOnCommand(handler: (command: RemoteCommand) => void): void {
    this.onCommand = handler
  }

  getStatus(): RemoteServerStatus {
    return {
      running: this.server !== null,
      port: this.port,
      urls: this.server ? getLocalIpv4Urls(this.port, this.token) : [],
      connectedClients: this.clients.size,
    }
  }

  async start(preferredPort = 4120): Promise<RemoteServerStatus> {
    if (this.server) {
      return this.getStatus()
    }

    this.token = randomBytes(12).toString('hex')
    const server = createServer((req, res) => this.handleHttp(req, res))
    server.on('upgrade', (req, socket) => this.handleUpgrade(req, socket))

    await new Promise<void>((resolve, reject) => {
      const onError = (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE' && preferredPort !== 0) {
          server.listen(0, '0.0.0.0')
          return
        }
        server.off('error', onError)
        reject(err)
      }
      server.on('error', onError)
      server.listen(preferredPort, '0.0.0.0', () => {
        server.off('error', onError)
        const address = server.address()
        if (address && typeof address === 'object') {
          this.port = address.port
        }
        resolve()
      })
    })

    this.server = server
    return this.getStatus()
  }

  async stop(): Promise<RemoteServerStatus> {
    for (const socket of this.clients) {
      socket.destroy()
    }
    this.clients.clear()

    if (this.server) {
      const current = this.server
      this.server = null
      await new Promise<void>((resolve) => {
        current.close(() => resolve())
      })
    }
    this.token = ''

    return this.getStatus()
  }

  broadcastState(state: unknown): void {
    const lightweightState = sanitizeRemoteState(state)
    this.lastState = lightweightState
    if (this.clients.size === 0) return
    const payload = encodeStateFrame(lightweightState)
    for (const socket of this.clients) {
      if (!socket.destroyed) {
        socket.write(payload)
      }
    }
  }

  private isAuthorized(req: IncomingMessage): boolean {
    if (!this.token) return false
    let provided: string | null = null
    try {
      provided = new URL(req.url ?? '/', 'http://localhost').searchParams.get('token')
    } catch {
      return false
    }
    if (!provided) return false
    const a = Buffer.from(provided, 'utf-8')
    const b = Buffer.from(this.token, 'utf-8')
    return a.length === b.length && timingSafeEqual(a, b)
  }

  private handleHttp(req: IncomingMessage, res: ServerResponse): void {
    const pathname = (req.url ?? '/').split('?')[0]
    if (pathname === '/' || pathname === '/index.html') {
      if (!this.isAuthorized(req)) {
        res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Akses ditolak: gunakan URL lengkap (dengan token) dari menu Pengaturan MIMBAR.')
        return
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        // Selalu ambil versi terbaru agar HP tidak menampilkan halaman remote lama dari cache.
        'Cache-Control': 'no-store, max-age=0',
      })
      res.end(REMOTE_HTML)
      return
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Tidak ditemukan')
  }

  private handleUpgrade(req: IncomingMessage, socket: Duplex): void {
    const key = req.headers['sec-websocket-key']
    if (!key) {
      socket.destroy()
      return
    }
    if (!this.isAuthorized(req)) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n')
      return
    }

    const accept = createHash('sha1').update(`${key}${WS_GUID}`).digest('base64')
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        '',
      ].join('\r\n'),
    )

    this.clients.add(socket)

    if (this.lastState !== null) {
      socket.write(encodeStateFrame(this.lastState))
    }

    let buffer = Buffer.alloc(0)
    socket.on('data', (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk])
      while (buffer.length >= 2) {
        let parsed: ReturnType<typeof decodeWsFrame>
        try {
          parsed = decodeWsFrame(buffer, MAX_CLIENT_FRAME_PAYLOAD)
        } catch {
          // 1009 = Message Too Big
          socket.end(encodeWsControlFrame(0x8, Buffer.from([0x03, 0xf1])))
          buffer = Buffer.alloc(0)
          this.clients.delete(socket)
          return
        }
        if (!parsed) break
        buffer = buffer.subarray(parsed.consumed)

        if (parsed.opcode === 0x8) {
          socket.end()
          return
        }
        if (parsed.opcode === 0x9) {
          socket.write(encodeWsControlFrame(0xa, parsed.payload))
          continue
        }
        if (parsed.opcode === 0x1) {
          try {
            const command = parseRemoteCommand(JSON.parse(parsed.payload.toString('utf-8')))
            if (command) this.onCommand?.(command)
          } catch {
            // Abaikan pesan JSON yang tidak valid
          }
        }
      }
    })

    const cleanup = () => {
      this.clients.delete(socket)
    }
    socket.on('close', cleanup)
    socket.on('error', cleanup)
  }
}

export function encodeWsTextFrame(text: string): Buffer {
  const payload = Buffer.from(text, 'utf-8')
  const length = payload.length
  if (length < 126) {
    return Buffer.concat([Buffer.from([0x81, length]), payload])
  }
  if (length < 65536) {
    const header = Buffer.alloc(4)
    header[0] = 0x81
    header[1] = 126
    header.writeUInt16BE(length, 2)
    return Buffer.concat([header, payload])
  }
  const header = Buffer.alloc(10)
  header[0] = 0x81
  header[1] = 127
  header.writeBigUInt64BE(BigInt(length), 2)
  return Buffer.concat([header, payload])
}

function encodeWsControlFrame(opcode: number, payload: Buffer): Buffer {
  const safePayload = payload.subarray(0, 125)
  return Buffer.concat([Buffer.from([0x80 | opcode, safePayload.length]), safePayload])
}

export function decodeWsFrame(
  buffer: Buffer,
  maxPayload = Number.POSITIVE_INFINITY,
): { opcode: number; payload: Buffer; consumed: number } | null {
  if (buffer.length < 2) return null
  const firstByte = buffer[0]
  const secondByte = buffer[1]
  const opcode = firstByte & 0x0f
  const masked = (secondByte & 0x80) !== 0
  let payloadLength = secondByte & 0x7f
  let offset = 2

  if (payloadLength === 126) {
    if (buffer.length < 4) return null
    payloadLength = buffer.readUInt16BE(2)
    offset = 4
  } else if (payloadLength === 127) {
    if (buffer.length < 10) return null
    payloadLength = Number(buffer.readBigUInt64BE(2))
    offset = 10
  }

  if (payloadLength > maxPayload) {
    throw new WsFrameTooLargeError(payloadLength)
  }

  const maskSize = masked ? 4 : 0
  const totalLength = offset + maskSize + payloadLength
  if (buffer.length < totalLength) return null

  const rawPayload = Buffer.from(buffer.subarray(offset + maskSize, totalLength))
  if (masked) {
    const mask = buffer.subarray(offset, offset + 4)
    for (let i = 0; i < rawPayload.length; i += 1) {
      rawPayload[i] ^= mask[i % 4]
    }
  }

  return { opcode, payload: rawPayload, consumed: totalLength }
}

/**
 * State untuk HP: tanpa latar (bisa berupa data URL besar) dan tanpa `location`
 * (path file lokal laptop). HP cukup tahu nama file dan jenis materinya.
 */
export function sanitizeRemoteState(state: unknown): unknown {
  const strip = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(strip)
    if (!value || typeof value !== 'object') return value
    const out: Record<string, unknown> = {}
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      if (key === 'location' || key === 'desktopBackgroundUrl') continue
      out[key] = strip(inner)
    }
    return out
  }
  return strip(state)
}

/** Frame state dengan jam laptop, agar timer di HP tetap akurat walau jam HP berbeda. */
function encodeStateFrame(state: unknown): Buffer {
  return encodeWsTextFrame(JSON.stringify({ type: 'state', payload: state, serverNow: Date.now() }))
}

function getLocalIpv4Urls(port: number, token: string): string[] {
  const query = `/?token=${encodeURIComponent(token)}`
  const interfaces = networkInterfaces()
  const urls: string[] = []
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal && !info.address.startsWith('169.254.')) {
        urls.push(`http://${info.address}:${port}${query}`)
      }
    }
  }
  urls.push(`http://127.0.0.1:${port}${query}`)
  return urls
}
