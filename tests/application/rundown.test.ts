import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppContainer } from '@/composition-root'
import { ColumnsLayoutCalculator } from '@/domain/services/layout-calculator'
import { MemoryPresetRepository } from '@/infrastructure/persistence/memory-preset-repository'
import { deriveRundownStatus, loadRundown } from '@/presentation/store/rundown-state'
import { createStageStore } from '@/presentation/store/stage.store'
import { parseRemoteCommand } from '../../src/main/infrastructure/remote-command-schema'

afterEach(() => vi.unstubAllGlobals())

function setup(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  const synced: unknown[] = []
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    },
    mimbarApi: { syncOutputState: (dto: unknown) => void synced.push(dto) },
  })
  const container = {
    audioEngine: {
      setOnTrackEnded: () => undefined,
      setChannelVolume: () => undefined,
      pauseChannel: () => undefined,
      setSlotVolume: () => undefined,
    },
    mediaPlayer: { load: async () => undefined },
    filePicker: {},
    presetRepository: new MemoryPresetRepository(),
    layoutCalculator: new ColumnsLayoutCalculator(),
  } as unknown as AppContainer
  return { store: createStageStore(container), data, synced }
}

describe('rundown acara', () => {
  it('maju per sesi, memuat preset, dan menyetel durasi timer', async () => {
    const { store } = setup()
    const s = store.getState()
    s.setShowFeature('speakerTimer', true)
    s.setLayoutMode('grid')
    await s.saveCurrentPreset('Paparan')
    const presetId = store.getState().presets[0].id
    s.setLayoutMode('single')

    s.addRundownItem({ title: 'Pembukaan' })
    s.addRundownItem({ title: 'Paparan Materi', presetId, durationMin: 20, note: 'mic 2' })
    s.addRundownItem({ title: 'Penutup' })

    expect(await store.getState().nextRundownItem()).toBe(true)
    expect(store.getState().rundown.currentIndex).toBe(0)
    expect(store.getState().stage.layoutMode).toBe('single')

    await store.getState().nextRundownItem()
    expect(store.getState().stage.layoutMode).toBe('grid')
    expect(store.getState().show.speakerDurationMs).toBe(20 * 60_000)

    const status = store.getState().dto.rundown
    expect(status).toEqual({
      total: 3,
      index: 1,
      current: { title: 'Paparan Materi', durationMin: 20 },
      next: { title: 'Penutup' },
    })
    // Catatan operator tidak ikut dikirim ke remote.
    expect(JSON.stringify(status)).not.toContain('mic 2')

    await store.getState().nextRundownItem()
    expect(await store.getState().nextRundownItem()).toBe(false)
    expect(store.getState().rundown.currentIndex).toBe(2)
  })

  it('preset yang sudah dihapus tidak menghentikan rundown', async () => {
    const { store } = setup()
    store.getState().addRundownItem({ title: 'Sesi', presetId: 'hilang' })
    expect(await store.getState().goToRundownItem(0)).toBe(false)
    expect(store.getState().rundown.currentIndex).toBe(0)
    expect(store.getState().errorMessage).toContain('Sesi')
  })

  it('urutan bisa diubah dan penanda sesi berjalan ikut berpindah', async () => {
    const { store } = setup()
    const s = store.getState()
    ;['A', 'B', 'C'].forEach((title) => s.addRundownItem({ title }))
    await store.getState().goToRundownItem(0)
    const [a, , c] = store.getState().rundown.items

    store.getState().moveRundownItem(a.id, 1)
    expect(store.getState().rundown.items.map((i) => i.title)).toEqual(['B', 'A', 'C'])
    expect(store.getState().rundown.currentIndex).toBe(1)

    store.getState().removeRundownItem(store.getState().rundown.items[0].id)
    expect(store.getState().rundown.currentIndex).toBe(0)
    store.getState().removeRundownItem(c.id)
    store.getState().updateRundownItem(a.id, { title: '  ', durationMin: -3 })
    expect(store.getState().rundown.items).toEqual([
      expect.objectContaining({ title: 'A', durationMin: null }),
    ])
  })

  it('tersimpan dan dipulihkan setelah aplikasi dibuka ulang', () => {
    const { store, data } = setup()
    store.getState().addRundownItem({ title: 'Doa', durationMin: 5 })
    const saved = data.get('mimbar:rundown')!
    expect(loadRundown().items[0]).toMatchObject({ title: 'Doa', durationMin: 5 })

    vi.unstubAllGlobals()
    const reopened = setup({ 'mimbar:rundown': saved }).store
    expect(reopened.getState().rundown.items).toHaveLength(1)
  })

  it('data rusak di penyimpanan diabaikan dengan aman', () => {
    setup({ 'mimbar:rundown': '{"items":[{"id":1},{"id":"x","title":"Ok"}],"currentIndex":9}' })
    expect(loadRundown()).toEqual({
      items: [{ id: 'x', title: 'Ok', presetId: null, note: '', durationMin: null }],
      currentIndex: -1,
    })
    expect(deriveRundownStatus({ items: [], currentIndex: -1 })).toBeUndefined()
  })

  it('remote HP bisa maju/mundur sesi', async () => {
    const { store } = setup()
    ;['A', 'B'].forEach((title) => store.getState().addRundownItem({ title }))
    expect(parseRemoteCommand({ type: 'rundownNext' })).toEqual({
      type: 'rundownNext',
    })
    await store.getState().handleRemoteCommand({ type: 'rundownNext' })
    await store.getState().handleRemoteCommand({ type: 'rundownNext' })
    await vi.waitFor(() => expect(store.getState().rundown.currentIndex).toBe(1))
    await store.getState().handleRemoteCommand({ type: 'rundownPrevious' })
    await vi.waitFor(() => expect(store.getState().rundown.currentIndex).toBe(0))
  })
})
