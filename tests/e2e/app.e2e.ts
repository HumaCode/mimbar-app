/**
 * Uji end-to-end aplikasi Electron asli (hasil `pnpm build`).
 * Jalankan: `pnpm test:e2e`. Jendela MIMBAR akan muncul sebentar di layar.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ElectronApp, type Page } from './electron-harness'

let app: ElectronApp
let main: Page

const isMain = (url: string) => !url.includes('mode=output') && !url.startsWith('devtools')

beforeAll(async () => {
  app = await ElectronApp.launch()
  main = await app.page(isMain)
  // Splash selesai → navigasi utama tampil.
  await main.waitFor(`document.body.innerText.includes('Cara Penggunaan')`, 20_000)
  await main.waitFor(`!document.querySelector('.mimbar-splash')`, 10_000)
}, 60_000)

afterAll(async () => {
  main?.close()
  await app?.close()
})

describe('MIMBAR e2e', () => {
  it('jendela renderer terisolasi dari Node', async () => {
    expect(await main.eval(`typeof require`)).toBe('undefined')
    expect(await main.eval(`typeof process`)).toBe('undefined')
    expect(await main.eval(`typeof window.mimbarApi?.syncOutputState`)).toBe('function')
    expect(await main.eval(`window.mimbarApi.getAppVersion()`)).toMatch(/^\d+\.\d+\.\d+/)
  })

  it('menambah slot dan mengganti tata letak di Panggung', async () => {
    const countSlots = `document.querySelectorAll('[aria-label="Papan kontrol slot"] article').length`
    const before = await main.eval<number>(countSlots)
    await main.click('Tambah slot')
    await main.waitFor(`${countSlots} === ${before + 1}`)
    await main.click('Grid')
    await main.waitFor(
      `[...document.querySelectorAll('[aria-label="Tata letak layar output"] button')].some((b) => b.innerText.trim() === 'Grid' && b.className.includes('shadow'))`,
    )
  })

  it('fitur tayangan baru muncul setelah diaktifkan di Pengaturan', async () => {
    await main.click('Panggung')
    expect(
      await main.eval(`!!document.querySelector('[aria-label="Kecepatan teks berjalan"]')`),
    ).toBe(false)
    await main.click('Pengaturan')
    await main.click('Teks Berjalan')
    await main.waitFor(
      `document.querySelector('[role="switch"][aria-label="Teks Berjalan"]')?.getAttribute('aria-checked') === 'true'`,
    )
    await main.click('Panggung')
    await main.waitFor(`!!document.querySelector('[aria-label="Kecepatan teks berjalan"]')`)
  })

  it('preset tersimpan ke disk lalu dipakai di rundown', async () => {
    await main.click('Preset')
    await main.fill('#preset-name-input', 'Rapat E2E')
    await main.click('Simpan preset')
    await main.waitFor(`document.body.innerText.includes('Rapat E2E')`)

    await main.fill('input[aria-label="Judul sesi"]', 'Paparan E2E')
    const presetId = await main.eval<string>(
      `[...document.querySelector('select[aria-label="Preset sesi"]').options].find((o) => o.text === 'Rapat E2E').value`,
    )
    await main.fill('select[aria-label="Preset sesi"]', presetId)
    await main.click('+ Tambah sesi')
    await main.click('Mulai sesi')
    await main.waitFor(
      `document.body.innerText.includes('BERJALAN') || document.body.innerText.includes('Berjalan')`,
    )

    await main.click('Panggung')
    await main.waitFor(`!!document.querySelector('[aria-label="Rundown acara"]')`)
    expect(
      await main.eval(
        `document.querySelector('[aria-label="Pilih sesi rundown"]').selectedOptions[0].text`,
      ),
    ).toContain('Paparan E2E')
  })

  it('output bisa dibuka (F) dan ditutup (Esc)', async () => {
    const press = (key: string) =>
      main.eval(
        `document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', bubbles: true }))`,
      )
    const overlay = `!!document.querySelector('[aria-label="Layar output MIMBAR"]')`
    const hasOutputWindow = async () =>
      (await app.targets()).some((t) => t.url.includes('mode=output'))

    await main.click('Panggung')
    await main.eval(`document.activeElement?.blur()`)
    await press('f')

    // Satu monitor → output tampil sebagai overlay di jendela utama;
    // ada monitor eksternal → jendela output terpisah.
    await expect
      .poll(async () => (await main.eval<boolean>(overlay)) || (await hasOutputWindow()), {
        timeout: 10_000,
      })
      .toBe(true)
    if (await hasOutputWindow()) {
      const output = await app.page((url) => url.includes('mode=output'))
      expect(await output.eval(`typeof require`)).toBe('undefined')
      output.close()
    }

    await press('Escape')
    await expect
      .poll(async () => (await main.eval<boolean>(overlay)) || (await hasOutputWindow()), {
        timeout: 10_000,
      })
      .toBe(false)
  })

  it('remote HP butuh token dan bisa mengendalikan rundown', async () => {
    const status = await main.eval<{ running: boolean; port: number; urls: string[] }>(
      `window.mimbarApi.startRemoteServer(4191)`,
    )
    expect(status.running).toBe(true)
    const url = new URL(status.urls[0])
    const token = url.searchParams.get('token')
    expect(token).toBeTruthy()
    const base = `http://127.0.0.1:${status.port}`

    expect((await fetch(`${base}/`)).status).toBeGreaterThanOrEqual(400)
    const page = await fetch(`${base}/?token=${token}`)
    expect(page.status).toBe(200)
    expect(page.headers.get('cache-control')).toContain('no-store')
    expect(await page.text()).toContain('MIMBAR')

    // Tambah sesi kedua, lalu maju lewat perintah WebSocket seperti HP.
    await main.click('Preset')
    await main.fill('input[aria-label="Judul sesi"]', 'Penutup E2E')
    await main.click('+ Tambah sesi')

    const ws = new WebSocket(`ws://127.0.0.1:${status.port}/?token=${token}`)
    const states: { rundown?: { index: number; current: { title: string } | null } }[] = []
    ws.addEventListener('message', (event) => {
      try {
        const frame = JSON.parse(String(event.data)) as { type?: string; payload?: unknown }
        if (frame.type === 'state') states.push(frame.payload as (typeof states)[number])
      } catch {
        // abaikan frame non-JSON
      }
    })
    await new Promise((ok, fail) => {
      ws.addEventListener('open', ok, { once: true })
      ws.addEventListener('error', fail, { once: true })
    })
    ws.send(JSON.stringify({ type: 'rundownNext' }))
    await main.click('Panggung')
    await main.waitFor(
      `document.querySelector('[aria-label="Pilih sesi rundown"]')?.selectedOptions[0]?.text.includes('Penutup E2E') && document.querySelector('[aria-label="Rundown acara"]').innerText.includes('2/2')`,
    )
    await expect
      .poll(() => states.some((s) => s.rundown?.current?.title === 'Penutup E2E'), {
        timeout: 5000,
      })
      .toBe(true)
    ws.close()

    // Token salah ditolak di WebSocket.
    const bad = new WebSocket(`ws://127.0.0.1:${status.port}/?token=salah`)
    const rejected = await new Promise<boolean>((ok) => {
      bad.addEventListener('open', () => ok(false), { once: true })
      bad.addEventListener('error', () => ok(true), { once: true })
      bad.addEventListener('close', () => ok(true), { once: true })
    })
    expect(rejected).toBe(true)
    await main.eval(`window.mimbarApi.stopRemoteServer()`)
  })
})
