import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppContainer } from '@/composition-root'
import { ColumnsLayoutCalculator } from '@/domain/services/layout-calculator'
import { MemoryPresetRepository } from '@/infrastructure/persistence/memory-preset-repository'
import { applyPresetShowSettings, defaultShowState } from '@/presentation/store/show-state'
import { createStageStore } from '@/presentation/store/stage.store'
import { fromMediaUrl } from '../../src/main/infrastructure/media-protocol'
import { OutputBackgroundStore } from '../../src/main/infrastructure/output-background-store'
import { PresetFileStore } from '../../src/main/infrastructure/preset-file-store'
import { authorizeDroppedAudio, setDroppedBackground } from '../../src/main/ipc/dialog-handlers'

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mimbar-p2-'))
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await rm(dir, { recursive: true, force: true })
})

function stubWindow(extraApi: Record<string, unknown> = {}) {
  const data = new Map<string, string>()
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    },
    mimbarApi: { syncOutputState: () => undefined, ...extraApi },
  })
}

function makeStore() {
  const container = {
    audioEngine: {
      setOnTrackEnded: () => undefined,
      loadTrack: vi.fn(async () => undefined),
      setChannelVolume: () => undefined,
      pauseChannel: () => undefined,
      setSlotVolume: () => undefined,
    },
    mediaPlayer: { load: async () => undefined },
    filePicker: {},
    presetRepository: new MemoryPresetRepository(),
    layoutCalculator: new ColumnsLayoutCalculator(),
  } as unknown as AppContainer
  return createStageStore(container)
}

describe('preset menyimpan pengaturan tayangan', () => {
  it('menyimpan teks, durasi, dan opsi; memuat ulang tanpa langsung menayangkan', async () => {
    stubWindow()
    const store = makeStore()
    const s = store.getState()
    s.setShowFeature('ticker', true)
    s.setShowFeature('speakerTimer', true)
    s.setShowFeature('blankFreeze', true)
    s.setTickerText('Selamat datang di Rakor 2026')
    s.setTickerSpeed('slow')
    s.setTickerVisible(true)
    s.setCountdownLabel('Rapat dimulai dalam')
    s.setSpeakerDuration(15)
    s.setSpeakerShowOnOutput(true)
    s.setBlankMode('background')
    s.toggleBlank()
    await s.saveCurrentPreset('Rakor')

    // Ubah semuanya, lalu muat preset.
    s.setTickerText('teks lain')
    s.setSpeakerDuration(5)
    s.setBlankMode('black')
    const presetId = store.getState().presets[0].id
    expect(await store.getState().loadPresetById(presetId)).toBe(true)

    const show = store.getState().show
    expect(show.tickerText).toBe('Selamat datang di Rakor 2026')
    expect(show.tickerSpeed).toBe('slow')
    expect(show.countdownLabel).toBe('Rapat dimulai dalam')
    expect(show.speakerDurationMs).toBe(15 * 60_000)
    expect(show.speakerRemainingMs).toBe(15 * 60_000)
    expect(show.speakerShowOnOutput).toBe(true)
    expect(show.blankMode).toBe('background')
    // Status tayang tidak ikut: memuat preset tidak boleh langsung blank / menayangkan teks.
    expect(show.blank).toBe(false)
    expect(show.tickerVisible).toBe(false)
    expect(store.getState().dto.overlay?.blank).toBeNull()
    expect(store.getState().dto.overlay?.ticker).toBeNull()
    // Saklar fitur tetap milik pengguna.
    expect(show.features.ticker).toBe(true)
  })

  it('preset lama tanpa pengaturan tayangan tidak mengubah pengaturan saat ini', () => {
    const current = { ...defaultShowState(), tickerText: 'tetap', speakerDurationMs: 7 * 60_000 }
    const next = applyPresetShowSettings(current, undefined)
    expect(next.tickerText).toBe('tetap')
    expect(next.speakerDurationMs).toBe(7 * 60_000)
  })

  it('penyimpanan preset di main tidak membuang field show, dan preset lama tetap valid', async () => {
    const store = new PresetFileStore(dir)
    const base = {
      id: 'p1',
      name: 'Acara',
      updatedAt: new Date().toISOString(),
      slots: [],
      audioChannel: { volume: 80, loop: false },
    }
    await store.save({
      ...base,
      show: { tickerText: 'Halo', speakerDurationMs: 600_000, blankMode: 'background' },
    })
    expect((await store.load('p1'))?.show).toEqual({
      tickerText: 'Halo',
      speakerDurationMs: 600_000,
      blankMode: 'background',
    })

    await store.save({ ...base, id: 'lama' })
    const old = await store.load('lama')
    expect(old).not.toBeNull()
    expect(old?.show).toBeUndefined()
  })
})

describe('drag & drop musik dan latar (main)', () => {
  it('hanya mengizinkan file audio yang ada', async () => {
    const song = join(dir, 'lagu.MP3')
    const doc = join(dir, 'catatan.pdf')
    await writeFile(song, 'x')
    await writeFile(doc, 'x')
    const ok = await authorizeDroppedAudio(song)
    expect(ok?.fileName).toBe('lagu.MP3')
    expect(fromMediaUrl(ok!.location)).toBe(song)
    expect(await authorizeDroppedAudio(doc)).toBeNull()
    expect(await authorizeDroppedAudio(join(dir, 'hilang.mp3'))).toBeNull()
    expect(await authorizeDroppedAudio(42)).toBeNull()
  })

  it('latar hasil drop disimpan dan bertahan setelah restart', async () => {
    const banner = join(dir, 'banner.mp4')
    await writeFile(banner, 'x')
    const bgStore = new OutputBackgroundStore(join(dir, 'bg.json'))
    const picked = await setDroppedBackground(banner, bgStore)
    expect(picked?.mediaType).toBe('video')
    expect((await bgStore.load())?.mediaType).toBe('video')

    const pdf = join(dir, 'materi.pdf')
    await writeFile(pdf, 'x')
    expect(await setDroppedBackground(pdf, bgStore)).toBeNull()
    // Pilihan sebelumnya tidak tertimpa oleh file yang ditolak.
    expect(fromMediaUrl((await bgStore.load())!.location)).toBe(banner)
  })
})

describe('drag & drop musik (store)', () => {
  it('menambahkan lagu valid ke playlist dan melaporkan file yang dilewati', async () => {
    stubWindow({
      authorizeDroppedAudio: async (file: { name: string }) =>
        file.name.endsWith('.mp3')
          ? { fileName: file.name, location: `media://local/file?path=${file.name}` }
          : null,
    })
    const store = makeStore()
    const files = [{ name: 'a.mp3' }, { name: 'b.mp3' }, { name: 'foto.jpg' }] as File[]

    const added = await store.getState().addDroppedAudioTracks(files)

    expect(added).toBe(2)
    expect(store.getState().dto.audioChannel.playlist.map((t) => t.fileName)).toEqual([
      'a.mp3',
      'b.mp3',
    ])
    expect(store.getState().errorMessage).toContain('1 file dilewati')
  })

  it('latar hasil drop langsung dipakai output', async () => {
    stubWindow({
      setDroppedBackground: async () => ({
        fileName: 'banner.mp4',
        location: 'media://local/file?path=banner.mp4',
        mediaType: 'video',
      }),
    })
    const store = makeStore()
    expect(await store.getState().setDroppedBackground({ name: 'banner.mp4' } as File)).toBe(true)
    expect(store.getState().dto.desktopBackgroundUrl).toBe('media://local/file?path=banner.mp4')
  })
})
