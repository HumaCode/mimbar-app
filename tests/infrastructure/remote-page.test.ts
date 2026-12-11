import { createConnection } from 'node:net'
import { Script } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { parseRemoteCommand } from '../../src/main/infrastructure/remote-command-schema'
import { REMOTE_HTML } from '../../src/main/infrastructure/remote-page'
import {
  decodeWsFrame,
  RemoteControlServer,
  sanitizeRemoteState,
} from '../../src/main/infrastructure/remote-server'

describe('halaman remote HP', () => {
  it('script halaman valid secara sintaks dan tidak memakai innerHTML untuk data state', () => {
    const script = /<script>([\s\S]*)<\/script>/.exec(REMOTE_HTML)?.[1]
    expect(script).toBeTruthy()
    expect(() => new Script(script!)).not.toThrow()
    // innerHTML hanya boleh untuk SVG statis milik halaman (prop "html" dan cincin timer).
    const innerHtmlUses = script!.match(/innerHTML/g) ?? []
    expect(innerHtmlUses.length).toBeLessThanOrEqual(2)
    expect(script).not.toMatch(/innerHTML\s*=\s*[^'"]*(fileName|\.name)/)
  })

  it('dilayani tanpa cache agar HP selalu memuat versi terbaru', async () => {
    const server = new RemoteControlServer()
    const { port } = await server.start(0)
    try {
      const res = await fetch(`http://127.0.0.1:${port}/?token=${server.getToken()}`)
      expect(res.headers.get('cache-control')).toContain('no-store')
      expect(await res.text()).toContain('id="blankBtn"')
    } finally {
      await server.stop()
    }
  })

  it('memuat tab Panggung, Tayangan, Musik dan tombol darurat', () => {
    for (const text of [
      'Panggung',
      'Tayangan',
      'Musik',
      'blankBtn',
      'freezeBtn',
      'speakerAdjust',
    ]) {
      expect(REMOTE_HTML).toContain(text)
    }
  })
})

describe('sanitizeRemoteState', () => {
  it('membuang path file lokal dan latar, tapi mempertahankan nama file', () => {
    const cleaned = sanitizeRemoteState({
      desktopBackgroundUrl: 'data:image/png;base64,AAAA',
      slots: [
        {
          id: 's1',
          media: {
            type: 'pdf',
            fileName: 'paparan.pdf',
            location: 'media://local/file?path=C:\\rahasia.pdf',
          },
        },
      ],
      audioChannel: {
        track: { fileName: 'lagu.mp3', location: 'C:\\musik\\lagu.mp3' },
        playlist: [],
      },
    }) as Record<string, unknown>

    const json = JSON.stringify(cleaned)
    expect(json).not.toContain('location')
    expect(json).not.toContain('rahasia')
    expect(json).not.toContain('desktopBackgroundUrl')
    expect(json).toContain('paparan.pdf')
    expect(json).toContain('lagu.mp3')
  })
})

describe('frame state', () => {
  it('menyertakan jam laptop (serverNow) untuk sinkron timer di HP', async () => {
    const server = new RemoteControlServer()
    const { port } = await server.start(0)
    try {
      server.broadcastState({ slots: [] })
      const socket = createConnection({ host: '127.0.0.1', port })
      const chunks: Buffer[] = []
      socket.on('data', (chunk) => chunks.push(chunk))
      socket.write(
        [
          `GET /?token=${server.getToken()} HTTP/1.1`,
          `Host: 127.0.0.1:${port}`,
          'Upgrade: websocket',
          'Connection: Upgrade',
          'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==',
          'Sec-WebSocket-Version: 13',
          '',
          '',
        ].join('\r\n'),
      )
      await new Promise((resolve) => setTimeout(resolve, 150))
      socket.destroy()
      const raw = Buffer.concat(chunks)
      const frameStart = raw.indexOf('\r\n\r\n') + 4
      const frame = decodeWsFrame(raw.subarray(frameStart))
      const msg = JSON.parse(frame!.payload.toString('utf-8'))
      expect(msg.type).toBe('state')
      expect(Math.abs(msg.serverNow - Date.now())).toBeLessThan(5000)
    } finally {
      await server.stop()
    }
  })
})

describe('perintah remote fitur tayangan', () => {
  it('memvalidasi perintah baru', () => {
    expect(parseRemoteCommand({ type: 'toggleBlank' })).not.toBeNull()
    expect(parseRemoteCommand({ type: 'speakerAdjust', minutes: 1 })).not.toBeNull()
    expect(parseRemoteCommand({ type: 'countdownStart', minutes: 5 })).not.toBeNull()
    expect(parseRemoteCommand({ type: 'setLayoutMode', mode: 'grid' })).not.toBeNull()
    expect(parseRemoteCommand({ type: 'setTickerVisible', visible: true })).not.toBeNull()

    expect(parseRemoteCommand({ type: 'countdownStart', minutes: 0 })).toBeNull()
    expect(parseRemoteCommand({ type: 'speakerAdjust', minutes: 999 })).toBeNull()
    expect(parseRemoteCommand({ type: 'setLayoutMode', mode: 'mosaic' })).toBeNull()
    expect(parseRemoteCommand({ type: 'setTickerVisible', visible: 'ya' })).toBeNull()
  })
})
