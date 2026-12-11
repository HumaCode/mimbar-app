import { RUNDOWN_MAX_ITEMS, emptyRundown, saveRundown, type RundownState } from '../rundown-state'
import type { StageStoreState, StoreRuntimeContext } from '../stage-store.types'

type RundownActionKeys =
  | 'addRundownItem'
  | 'updateRundownItem'
  | 'removeRundownItem'
  | 'moveRundownItem'
  | 'clearRundown'
  | 'goToRundownItem'
  | 'nextRundownItem'
  | 'previousRundownItem'
  | 'stopRundown'

const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `rd-${Date.now()}-${Math.random().toString(36).slice(2)}`

const cleanTitle = (title: string) => title.trim().slice(0, 120)
const cleanDuration = (value: number | null | undefined) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.min(300, Math.round(value))
    : null

export function createRundownActions(
  ctx: StoreRuntimeContext,
): Pick<StageStoreState, RundownActionKeys> {
  const { set, get, buildDto, syncExternal } = ctx

  /** Simpan rundown baru lalu kirim ringkasannya ke remote HP. */
  const update = (next: RundownState) => {
    set({ rundown: next })
    saveRundown(next)
    const dto = buildDto(get().stage, get().customBackgroundUrl, get().desktopWallpaperUrl)
    set({ dto })
    syncExternal(dto)
  }

  const goTo = async (index: number): Promise<boolean> => {
    const { items } = get().rundown
    if (index < 0 || index >= items.length) return false
    const item = items[index]
    update({ ...get().rundown, currentIndex: index })

    let ok = true
    if (item.presetId) {
      ok = await get().loadPresetById(item.presetId)
      if (!ok) {
        set({
          errorMessage: `Preset untuk sesi "${item.title}" tidak ditemukan. Sesi tetap dipindahkan.`,
        })
      }
    }
    // Durasi sesi menyetel timer pembicara (tanpa langsung menjalankannya).
    if (item.durationMin && get().show.features.speakerTimer) {
      get().setSpeakerDuration(item.durationMin)
    }
    return ok
  }

  return {
    addRundownItem: (item) => {
      const title = cleanTitle(item.title)
      const { rundown } = get()
      if (!title || rundown.items.length >= RUNDOWN_MAX_ITEMS) return
      update({
        ...rundown,
        items: [
          ...rundown.items,
          {
            id: newId(),
            title,
            presetId: item.presetId ?? null,
            note: (item.note ?? '').slice(0, 500),
            durationMin: cleanDuration(item.durationMin),
          },
        ],
      })
    },

    updateRundownItem: (id, patch) => {
      const { rundown } = get()
      update({
        ...rundown,
        items: rundown.items.map((item) => {
          if (item.id !== id) return item
          const title = patch.title !== undefined ? cleanTitle(patch.title) : item.title
          return {
            ...item,
            title: title || item.title,
            presetId: patch.presetId !== undefined ? patch.presetId : item.presetId,
            note: patch.note !== undefined ? patch.note.slice(0, 500) : item.note,
            durationMin:
              patch.durationMin !== undefined ? cleanDuration(patch.durationMin) : item.durationMin,
          }
        }),
      })
    },

    removeRundownItem: (id) => {
      const { rundown } = get()
      const index = rundown.items.findIndex((item) => item.id === id)
      if (index < 0) return
      const items = rundown.items.filter((item) => item.id !== id)
      let currentIndex = rundown.currentIndex
      // Sesi berjalan dihapus → kembali ke "belum dimulai" untuk sesi itu; geser bila di atasnya.
      if (index === currentIndex) currentIndex = -1
      else if (index < currentIndex) currentIndex -= 1
      update({ items, currentIndex })
    },

    moveRundownItem: (id, delta) => {
      const { rundown } = get()
      const from = rundown.items.findIndex((item) => item.id === id)
      const to = from + delta
      if (from < 0 || to < 0 || to >= rundown.items.length) return
      const items = [...rundown.items]
      ;[items[from], items[to]] = [items[to], items[from]]
      // Penanda "sedang berjalan" ikut dengan sesinya.
      let currentIndex = rundown.currentIndex
      if (currentIndex === from) currentIndex = to
      else if (currentIndex === to) currentIndex = from
      update({ items, currentIndex })
    },

    clearRundown: () => update(emptyRundown()),

    goToRundownItem: goTo,
    nextRundownItem: () => goTo(get().rundown.currentIndex + 1),
    previousRundownItem: () => goTo(get().rundown.currentIndex - 1),
    stopRundown: () => update({ ...get().rundown, currentIndex: -1 }),
  }
}
