import { createConnection } from 'node:net'
import { describe, expect, it } from 'vitest'
import type { RemoteCommand } from '../../src/shared/ipc-contract'
import { parseRemoteCommand } from '../../src/main/infrastructure/remote-command-schema'
import {
  decodeWsFrame,
  encodeWsTextFrame,
  MAX_CLIENT_FRAME_PAYLOAD,
  RemoteControlServer,
  WsFrameTooLargeError,
} from '../../src/main/infrastructure/remote-server'

function maskedTextFrame(text: string): Buffer {
  const payload = Buffer.from(text, 'utf-8')
  const mask = Buffer.from([0x01, 0x02, 0x03, 0x04])
  const masked = Buffer.from(payload)
  for (let i = 0; i < masked.length; i += 1) masked[i] ^= mask[i % 4]
  let header: Buffer
  if (payload.length < 126) {
    header = Buffer.from([0x81, 0x80 | payload.length])
  } else {
    header = Buffer.alloc(4)
    header[0] = 0x81
    header[1] = 0x80 | 126
    header.writeUInt16BE(payload.length, 2)
  }
  return Buffer.concat([header, mask, masked])
}

/** Membuka koneksi WebSocket mentah; resolve dengan baris status respons upgrade. */
function openRawWs(port: number, path: string) {
  const socket = createConnection({ host: '127.0.0.1', port })
  const received: Buffer[] = []
  const statusLine = new Promise<string>((resolve) => {
    socket.once('data', (chunk) => {
      received.push(chunk)
      resolve(chunk.toString('latin1').split('\r\n')[0])
    })
  })
  const closed = new Promise<void>((resolve) => socket.once('close', () => resolve()))
  socket.write(
    [
      `GET ${path} HTTP/1.1`,
      `Host: 127.0.0.1:${port}`,
      'Upgrade: websocket',
      'Connection: Upgrade',
      'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==',
      'Sec-WebSocket-Version: 13',
      '',
      '',
    ].join('\r\n'),
  )
  return { socket, statusLine, closed }
}

describe('RemoteControlServer & WebSocket Framing', () => {
  it('melakukan encode dan decode frame teks WebSocket (termasuk masked frame)', () => {
    const message = JSON.stringify({ type: 'toggleSlot', slotId: 'slot-1' })
    const encoded = encodeWsTextFrame(message)
    const decoded = decodeWsFrame(encoded)

    expect(decoded).not.toBeNull()
    expect(decoded?.opcode).toBe(0x1)
    expect(decoded?.payload.toString('utf-8')).toBe(message)

    // Uji masked frame dari klien browser
    const payload = Buffer.from('halo', 'utf-8')
    const mask = Buffer.from([0x12, 0x34, 0x56, 0x78])
    const maskedPayload = Buffer.from(payload)
    for (let i = 0; i < maskedPayload.length; i += 1) {
      maskedPayload[i] ^= mask[i % 4]
    }
    const maskedFrame = Buffer.concat([
      Buffer.from([0x81, 0x80 | payload.length]),
      mask,
      maskedPayload,
    ])
    const decodedMasked = decodeWsFrame(maskedFrame)
    expect(decodedMasked?.payload.toString('utf-8')).toBe('halo')
  })

  it('menjalankan dan menghentikan server HTTP remote pada port acak', async () => {
    const server = new RemoteControlServer()
    const started = await server.start(0)
    expect(started.running).toBe(true)
    expect(started.port).toBeGreaterThan(0)
    expect(started.urls.length).toBeGreaterThan(0)

    const localUrl = started.urls.find((url) => url.includes('127.0.0.1'))!
    expect(localUrl).toContain(`token=${server.getToken()}`)
    const res = await fetch(localUrl)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('MIMBAR Remote')

    const stopped = await server.stop()
    expect(stopped.running).toBe(false)
  })

  it('menolak HTTP dan WebSocket tanpa token yang benar', async () => {
    const server = new RemoteControlServer()
    const { port } = await server.start(0)
    try {
      expect((await fetch(`http://127.0.0.1:${port}/`)).status).toBe(401)
      expect((await fetch(`http://127.0.0.1:${port}/?token=salah`)).status).toBe(401)

      const bad = openRawWs(port, '/?token=salah')
      expect(await bad.statusLine).toContain('401')
      bad.socket.destroy()

      const good = openRawWs(port, `/?token=${server.getToken()}`)
      expect(await good.statusLine).toContain('101')
      good.socket.destroy()
    } finally {
      await server.stop()
    }
  })

  it('token berubah setiap server dinyalakan ulang', async () => {
    const server = new RemoteControlServer()
    await server.start(0)
    const first = server.getToken()
    await server.stop()
    expect(server.getToken()).toBe('')
    await server.start(0)
    expect(server.getToken()).not.toBe(first)
    await server.stop()
  })

  it('decodeWsFrame menolak frame yang melebihi batas sebelum payload tiba', () => {
    const header = Buffer.alloc(14)
    header[0] = 0x81
    header[1] = 0x80 | 127
    header.writeBigUInt64BE(BigInt(1024 * 1024 * 1024), 2)
    expect(() => decodeWsFrame(header, MAX_CLIENT_FRAME_PAYLOAD)).toThrow(WsFrameTooLargeError)
  })

  it('memutus klien yang mengirim frame terlalu besar', async () => {
    const server = new RemoteControlServer()
    const { port } = await server.start(0)
    try {
      const ws = openRawWs(port, `/?token=${server.getToken()}`)
      await ws.statusLine
      const header = Buffer.alloc(14)
      header[0] = 0x81
      header[1] = 0x80 | 127
      header.writeBigUInt64BE(BigInt(MAX_CLIENT_FRAME_PAYLOAD + 1), 2)
      ws.socket.write(header)
      ws.socket.end()
      await ws.closed
      expect(server.getStatus().connectedClients).toBe(0)
    } finally {
      await server.stop()
    }
  })

  it('hanya meneruskan perintah yang lolos validasi', async () => {
    const server = new RemoteControlServer()
    const commands: RemoteCommand[] = []
    server.setOnCommand((cmd) => commands.push(cmd))
    const { port } = await server.start(0)
    try {
      const ws = openRawWs(port, `/?token=${server.getToken()}`)
      await ws.statusLine
      ws.socket.write(maskedTextFrame(JSON.stringify({ type: 'hapusSemua' })))
      ws.socket.write(
        maskedTextFrame('{"type":"setSlotScroll","slotId":"s1","leftRatio":2,"topRatio":0}'),
      )
      ws.socket.write(maskedTextFrame('bukan json'))
      ws.socket.write(maskedTextFrame(JSON.stringify({ type: 'toggleSlot', slotId: 'slot-1' })))
      await new Promise((resolve) => setTimeout(resolve, 100))
      expect(commands).toEqual([{ type: 'toggleSlot', slotId: 'slot-1' }])
      ws.socket.destroy()
    } finally {
      await server.stop()
    }
  })
})

describe('parseRemoteCommand', () => {
  it('menerima perintah valid', () => {
    expect(parseRemoteCommand({ type: 'setAudioVolume', volume: 50 })).toEqual({
      type: 'setAudioVolume',
      volume: 50,
    })
    expect(parseRemoteCommand({ type: 'stepPdfPage', slotId: 'a', delta: -1 })).not.toBeNull()
  })

  it('menolak tipe tak dikenal, nilai di luar rentang, dan slotId kepanjangan', () => {
    expect(parseRemoteCommand({ type: 'unknown' })).toBeNull()
    expect(parseRemoteCommand({ type: 'setAudioVolume', volume: 500 })).toBeNull()
    expect(parseRemoteCommand({ type: 'stepPdfPage', slotId: 'a', delta: 5 })).toBeNull()
    expect(parseRemoteCommand({ type: 'seekSlotVideo', slotId: 'a', time: -1 })).toBeNull()
    expect(parseRemoteCommand({ type: 'toggleSlot', slotId: 'x'.repeat(65) })).toBeNull()
    expect(parseRemoteCommand(null)).toBeNull()
  })
})
