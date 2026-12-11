import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { Duplex } from 'node:stream'
import { networkInterfaces } from 'node:os'
import type { RemoteCommand, RemoteServerStatus } from '@shared/ipc-contract'
import { parseRemoteCommand } from './remote-command-schema'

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
    const payload = encodeWsTextFrame(JSON.stringify({ type: 'state', payload: lightweightState }))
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
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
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
      socket.write(encodeWsTextFrame(JSON.stringify({ type: 'state', payload: this.lastState })))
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

function sanitizeRemoteState(state: unknown): unknown {
  if (!state || typeof state !== 'object' || !('desktopBackgroundUrl' in state)) {
    return state
  }
  const { desktopBackgroundUrl: _omitted, ...rest } = state as Record<string, unknown>
  return rest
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

const REMOTE_HTML = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>MIMBAR Remote</title>
  <style>
    :root { color-scheme: light; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #F9F8F4; color: #272724; padding: 16px; }
    .card { background: #fff; border: 1px solid #DFD9CE; border-radius: 16px; padding: 14px; margin-bottom: 12px; }
    .row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .btn { border: 1px solid #DFD9CE; background: #F2EFE9; color: #272724; border-radius: 10px; padding: 10px 14px; font-weight: 600; font-size: 13px; cursor: pointer; }
    .btn-accent { background: #4C7C73; color: #fff; border-color: #4C7C73; }
    .muted { font-size: 12px; color: #65635C; }
    input[type="range"] { width: 100%; accent-color: #4C7C73; margin-top: 8px; }
  </style>
</head>
<body>
  <div class="card row">
    <div>
      <strong>MIMBAR Remote</strong>
      <div id="status" class="muted">Menghubungkan...</div>
    </div>
    <button id="outputBtn" class="btn btn-accent">Output</button>
  </div>
  <div id="slots"></div>
  <div class="card">
    <div class="row">
      <div>
        <strong>Musik Latar</strong>
        <div id="trackName" class="muted">-</div>
      </div>
      <button id="audioBtn" class="btn">Putar / Jeda</button>
    </div>
    <input id="audioVol" type="range" min="0" max="100" value="80" />
  </div>
  <script>
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const token = new URLSearchParams(location.search).get('token') || '';
    const ws = new WebSocket(proto + '//' + location.host + '/?token=' + encodeURIComponent(token));
    const send = (cmd) => ws.readyState === 1 && ws.send(JSON.stringify(cmd));
    let currentState = null;

    ws.onopen = () => { document.getElementById('status').textContent = 'Terhubung'; };
    ws.onclose = () => { document.getElementById('status').textContent = 'Terputus'; };
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type !== 'state') return;
      currentState = msg.payload;
      render();
    };

    document.getElementById('outputBtn').onclick = () => {
      if (!currentState) return;
      send({ type: currentState.outputOpen ? 'closeOutput' : 'openOutput' });
    };
    document.getElementById('audioBtn').onclick = () => send({ type: 'toggleAudio' });
    document.getElementById('audioVol').oninput = (e) => send({ type: 'setAudioVolume', volume: Number(e.target.value) });

    function render() {
      const s = currentState;
      document.getElementById('outputBtn').textContent = s.outputOpen ? 'Tutup Output' : 'Tampilkan Output';
      document.getElementById('trackName').textContent = s.audioChannel.track ? s.audioChannel.track.fileName : 'Belum ada lagu';
      document.getElementById('audioBtn').textContent = s.audioChannel.playing ? 'Jeda Musik' : 'Putar Musik';
      document.getElementById('audioVol').value = s.audioChannel.volume;

      const root = document.getElementById('slots');
      root.innerHTML = '';
      s.slots.forEach((slot, idx) => {
        const el = document.createElement('div');
        el.className = 'card';
        el.innerHTML =
          '<div class="row"><div><strong>' + (idx + 1) + '. ' + slot.name + '</strong>' +
          '<div class="muted">' + (slot.media ? slot.media.fileName : 'Kosong') + '</div></div>' +
          '<button class="btn ' + (slot.active ? 'btn-accent' : '') + '">' + (slot.active ? 'Tayang' : 'Siaga') + '</button></div>';
        el.querySelector('button').onclick = () => send({ type: 'toggleSlot', slotId: slot.id });

        if (slot.media && slot.media.type === 'pdf') {
          const pdfRow = document.createElement('div');
          pdfRow.className = 'row';
          pdfRow.style.marginTop = '8px';
          pdfRow.innerHTML = '<button class="btn">‹ Hal</button><span class="muted">Hal ' + slot.page + '</span><button class="btn">Hal ›</button>';
          const btns = pdfRow.querySelectorAll('button');
          btns[0].onclick = () => send({ type: 'stepPdfPage', slotId: slot.id, delta: -1 });
          btns[1].onclick = () => send({ type: 'stepPdfPage', slotId: slot.id, delta: 1 });
          el.appendChild(pdfRow);
        }

        const slider = document.createElement('input');
        slider.type = 'range'; slider.min = '0'; slider.max = '100'; slider.value = String(slot.volume);
        slider.oninput = (e) => send({ type: 'setSlotVolume', slotId: slot.id, volume: Number(e.target.value) });
        el.appendChild(slider);
        root.appendChild(el);
      });
    }
  </script>
</body>
</html>`
