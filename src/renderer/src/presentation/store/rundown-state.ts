import type { RundownStatusDto } from '../../application/dto/stage.dto'

/** Satu sesi pada susunan acara (rundown). */
export interface RundownItem {
  id: string
  title: string
  /** Preset yang dimuat saat sesi ini dimulai; null bila sesi tanpa materi (mis. doa, rehat). */
  presetId: string | null
  /** Catatan untuk operator, tidak tampil di proyektor. */
  note: string
  /** Durasi sesi dalam menit; dipakai sebagai durasi timer pembicara bila fiturnya aktif. */
  durationMin: number | null
}

export interface RundownState {
  items: RundownItem[]
  /** Indeks sesi yang sedang berjalan; -1 berarti rundown belum dimulai. */
  currentIndex: number
}

const STORAGE_KEY = 'mimbar:rundown'
const MAX_ITEMS = 100

export const emptyRundown = (): RundownState => ({ items: [], currentIndex: -1 })

function sanitizeItem(raw: unknown): RundownItem | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || typeof r.title !== 'string') return null
  const duration = typeof r.durationMin === 'number' ? r.durationMin : null
  return {
    id: r.id,
    title: r.title.slice(0, 120),
    presetId: typeof r.presetId === 'string' ? r.presetId : null,
    note: typeof r.note === 'string' ? r.note.slice(0, 500) : '',
    durationMin:
      duration !== null && Number.isFinite(duration) && duration > 0
        ? Math.min(300, Math.round(duration))
        : null,
  }
}

export function loadRundown(): RundownState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyRundown()
    const parsed = JSON.parse(raw) as { items?: unknown; currentIndex?: unknown }
    const items = (Array.isArray(parsed.items) ? parsed.items : [])
      .map(sanitizeItem)
      .filter((item): item is RundownItem => item !== null)
      .slice(0, MAX_ITEMS)
    const index = typeof parsed.currentIndex === 'number' ? Math.floor(parsed.currentIndex) : -1
    return { items, currentIndex: index >= 0 && index < items.length ? index : -1 }
  } catch {
    return emptyRundown()
  }
}

export function saveRundown(rundown: RundownState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rundown))
  } catch {
    // Penyimpanan penuh / tidak tersedia: rundown tetap berjalan di memori.
  }
}

export const RUNDOWN_MAX_ITEMS = MAX_ITEMS

/** Ringkasan untuk remote HP: sesi saat ini & berikutnya, tanpa catatan operator. */
export function deriveRundownStatus(rundown: RundownState): RundownStatusDto | undefined {
  const { items, currentIndex } = rundown
  if (items.length === 0) return undefined
  const current = currentIndex >= 0 ? items[currentIndex] : undefined
  const next = items[currentIndex + 1]
  return {
    total: items.length,
    index: currentIndex,
    current: current ? { title: current.title, durationMin: current.durationMin } : null,
    next: next ? { title: next.title } : null,
  }
}
