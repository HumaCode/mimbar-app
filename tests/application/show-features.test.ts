import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppContainer } from '@/composition-root'
import { ColumnsLayoutCalculator } from '@/domain/services/layout-calculator'
import {
  defaultShowState,
  deriveOverlay,
  formatClock,
  loadShowState,
  SHOW_STORAGE_KEY,
} from '@/presentation/store/show-state'
import { createStageStore } from '@/presentation/store/stage.store'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

let storage: ReturnType<typeof memoryStorage>
let synced: unknown[]

beforeEach(() => {
  storage = memoryStorage()
  synced = []
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: storage,
    mimbarApi: { syncOutputState: (dto: unknown) => synced.push(dto) },
  })
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-11T09:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function makeStore() {
  const container = {
    audioEngine: { setOnTrackEnded: () => undefined },
    mediaPlayer: { load: async () => undefined },
    layoutCalculator: new ColumnsLayoutCalculator(),
  } as unknown as AppContainer
  return createStageStore(container)
}

describe('fitur tayangan opsional', () => {
  it('semua fitur mati secara default dan tidak ada lapisan di output', () => {
    const store = makeStore()
    expect(store.getState().show.features).toEqual({
      ticker: false,
      countdown: false,
      speakerTimer: false,
      blankFreeze: false,
    })
    expect(store.getState().dto.overlay).toEqual({
      blank: null,
      freeze: false,
      ticker: null,
      countdown: null,
      speakerTimer: null,
    })
  })

  it('blank/freeze tidak berpengaruh sampai fiturnya diaktifkan', () => {
    const store = makeStore()
    store.getState().toggleBlank()
    expect(store.getState().dto.overlay?.blank).toBeNull()

    store.getState().setShowFeature('blankFreeze', true)
    store.getState().toggleBlank()
    store.getState().toggleFreeze()
    expect(store.getState().dto.overlay?.blank).toEqual({ mode: 'black' })
    expect(store.getState().dto.overlay?.freeze).toBe(true)

    // Mematikan fitur langsung membersihkan output.
    store.getState().setShowFeature('blankFreeze', false)
    expect(store.getState().dto.overlay?.blank).toBeNull()
    expect(store.getState().dto.overlay?.freeze).toBe(false)
  })

  it('setiap perubahan dikirim ke jendela output', () => {
    const store = makeStore()
    store.getState().setShowFeature('ticker', true)
    store.getState().setTickerText('Selamat datang')
    store.getState().setTickerVisible(true)
    const last = synced.at(-1) as { overlay: { ticker: unknown } }
    expect(last.overlay.ticker).toEqual({ text: 'Selamat datang', speed: 'normal' })
  })

  it('hitung mundur memakai waktu selesai absolut dan bisa ditambah/dikurangi', () => {
    const store = makeStore()
    store.getState().setShowFeature('countdown', true)
    store.getState().startCountdown(5)
    const start = Date.now()
    expect(store.getState().dto.overlay?.countdown?.endsAt).toBe(start + 5 * 60_000)

    store.getState().adjustCountdown(2)
    expect(store.getState().dto.overlay?.countdown?.endsAt).toBe(start + 7 * 60_000)

    store.getState().stopCountdown()
    expect(store.getState().dto.overlay?.countdown).toBeNull()
  })

  it('timer pembicara bisa dijeda, dilanjutkan, dan lewat dari nol', () => {
    const store = makeStore()
    store.getState().setShowFeature('speakerTimer', true)
    store.getState().setSpeakerShowOnOutput(true)
    store.getState().setSpeakerDuration(2)
    store.getState().startSpeakerTimer()

    vi.advanceTimersByTime(30_000)
    store.getState().pauseSpeakerTimer()
    expect(store.getState().show.speakerRemainingMs).toBe(90_000)
    expect(store.getState().dto.overlay?.speakerTimer).toEqual({
      endsAt: null,
      remainingMs: 90_000,
    })

    store.getState().startSpeakerTimer()
    vi.advanceTimersByTime(120_000)
    store.getState().pauseSpeakerTimer()
    expect(store.getState().show.speakerRemainingMs).toBe(-30_000)

    store.getState().resetSpeakerTimer()
    expect(store.getState().show.speakerRemainingMs).toBe(120_000)
  })

  it('menyimpan pilihan fitur dan preferensi, tapi tidak status tayang', () => {
    const store = makeStore()
    store.getState().setShowFeature('ticker', true)
    store.getState().setTickerText('Info')
    store.getState().setTickerVisible(true)
    store.getState().setShowFeature('blankFreeze', true)
    store.getState().toggleBlank()

    expect(storage.getItem(SHOW_STORAGE_KEY)).not.toBeNull()
    const restored = loadShowState()
    expect(restored.features.ticker).toBe(true)
    expect(restored.tickerText).toBe('Info')
    expect(restored.tickerVisible).toBe(false)
    expect(restored.blank).toBe(false)
  })
})

describe('deriveOverlay & formatClock', () => {
  it('teks berjalan kosong tidak ditayangkan', () => {
    const show = defaultShowState()
    show.features.ticker = true
    show.tickerVisible = true
    show.tickerText = '   '
    expect(deriveOverlay(show).ticker).toBeNull()
  })

  it('memformat menit, jam, dan waktu minus', () => {
    expect(formatClock(5 * 60_000)).toBe('05:00')
    expect(formatClock(61_500)).toBe('01:02')
    expect(formatClock(3_725_000)).toBe('1:02:05')
    expect(formatClock(-30_000)).toBe('-00:30')
    expect(formatClock(0)).toBe('00:00')
  })
})

describe('perintah fitur tayangan dari remote HP', () => {
  it('diabaikan bila fiturnya nonaktif, dijalankan bila aktif', async () => {
    const store = makeStore()
    await store.getState().handleRemoteCommand({ type: 'toggleBlank' })
    await store.getState().handleRemoteCommand({ type: 'countdownStart', minutes: 5 })
    expect(store.getState().show.blank).toBe(false)
    expect(store.getState().show.countdownEndsAt).toBeNull()

    store.getState().setShowFeature('blankFreeze', true)
    store.getState().setShowFeature('countdown', true)
    store.getState().setShowFeature('speakerTimer', true)
    await store.getState().handleRemoteCommand({ type: 'toggleBlank' })
    await store.getState().handleRemoteCommand({ type: 'countdownStart', minutes: 5 })
    await store.getState().handleRemoteCommand({ type: 'speakerStart' })
    await store.getState().handleRemoteCommand({ type: 'setLayoutMode', mode: 'grid' })

    expect(store.getState().show.blank).toBe(true)
    expect(store.getState().show.countdownEndsAt).toBe(Date.now() + 5 * 60_000)
    expect(store.getState().show.speakerEndsAt).not.toBeNull()
    expect(store.getState().dto.layoutMode).toBe('grid')
    expect(store.getState().dto.showStatus?.features.blankFreeze).toBe(true)
    expect(store.getState().dto.showStatus?.blank).toBe(true)
  })
})
