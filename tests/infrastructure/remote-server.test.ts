import { describe, expect, it } from 'vitest'
import {
  decodeWsFrame,
  encodeWsTextFrame,
  RemoteControlServer,
} from '../../src/main/infrastructure/remote-server'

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

    const res = await fetch(`http://127.0.0.1:${started.port}/`)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('MIMBAR Remote')

    const stopped = await server.stop()
    expect(stopped.running).toBe(false)
  })
})

