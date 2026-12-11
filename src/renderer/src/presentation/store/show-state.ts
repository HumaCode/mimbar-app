import type { OverlayDto, ShowStatusDto } from '../../application/dto/stage.dto'
import type { PresetShowSettings } from '../../domain/entities/preset'

/** Fitur tayangan opsional; semuanya mati sampai diaktifkan di Pengaturan. */
export interface ShowFeatures {
  ticker: boolean
  countdown: boolean
  speakerTimer: boolean
  blankFreeze: boolean
}

export type TickerSpeed = 'slow' | 'normal' | 'fast'
export type BlankMode = 'black' | 'background'

export interface ShowState {
  features: ShowFeatures
  blank: boolean
  blankMode: BlankMode
  freeze: boolean
  tickerText: string
  tickerSpeed: TickerSpeed
  tickerVisible: boolean
  countdownLabel: string
  /** Waktu selesai (epoch ms); null bila hitung mundur tidak tampil. */
  countdownEndsAt: number | null
  speakerDurationMs: number
  /** Waktu selesai saat berjalan; null saat dijeda/berhenti. */
  speakerEndsAt: number | null
  /** Sisa waktu saat dijeda. */
  speakerRemainingMs: number
  speakerShowOnOutput: boolean
}

export const SHOW_STORAGE_KEY = 'mimbar:show-settings'

const DEFAULT_SPEAKER_MS = 10 * 60_000

export function defaultShowState(): ShowState {
  return {
    features: { ticker: false, countdown: false, speakerTimer: false, blankFreeze: false },
    blank: false,
    blankMode: 'black',
    freeze: false,
    tickerText: '',
    tickerSpeed: 'normal',
    tickerVisible: false,
    countdownLabel: 'Acara akan segera dimulai',
    countdownEndsAt: null,
    speakerDurationMs: DEFAULT_SPEAKER_MS,
    speakerEndsAt: null,
    speakerRemainingMs: DEFAULT_SPEAKER_MS,
    speakerShowOnOutput: false,
  }
}

/** Bagian yang disimpan antar sesi: pilihan fitur dan preferensi, bukan status tayang. */
type PersistedShow = Pick<
  ShowState,
  | 'features'
  | 'blankMode'
  | 'tickerText'
  | 'tickerSpeed'
  | 'countdownLabel'
  | 'speakerDurationMs'
  | 'speakerShowOnOutput'
>

export function loadShowState(): ShowState {
  const base = defaultShowState()
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SHOW_STORAGE_KEY) : null
    if (!raw) return base
    const saved = JSON.parse(raw) as Partial<PersistedShow>
    const features = { ...base.features }
    for (const key of Object.keys(features) as (keyof ShowFeatures)[]) {
      if (typeof saved.features?.[key] === 'boolean') features[key] = saved.features[key]
    }
    const duration =
      typeof saved.speakerDurationMs === 'number' &&
      saved.speakerDurationMs >= 60_000 &&
      saved.speakerDurationMs <= 5 * 3_600_000
        ? saved.speakerDurationMs
        : base.speakerDurationMs
    return {
      ...base,
      features,
      blankMode: saved.blankMode === 'background' ? 'background' : 'black',
      tickerText: typeof saved.tickerText === 'string' ? saved.tickerText : '',
      tickerSpeed:
        saved.tickerSpeed === 'slow' || saved.tickerSpeed === 'fast' ? saved.tickerSpeed : 'normal',
      countdownLabel:
        typeof saved.countdownLabel === 'string' ? saved.countdownLabel : base.countdownLabel,
      speakerDurationMs: duration,
      speakerRemainingMs: duration,
      speakerShowOnOutput: saved.speakerShowOnOutput === true,
    }
  } catch {
    return base
  }
}

export function saveShowState(show: ShowState): void {
  const persisted: PersistedShow = {
    features: show.features,
    blankMode: show.blankMode,
    tickerText: show.tickerText,
    tickerSpeed: show.tickerSpeed,
    countdownLabel: show.countdownLabel,
    speakerDurationMs: show.speakerDurationMs,
    speakerShowOnOutput: show.speakerShowOnOutput,
  }
  try {
    window.localStorage.setItem(SHOW_STORAGE_KEY, JSON.stringify(persisted))
  } catch {
    // Abaikan bila storage tidak tersedia
  }
}

/** Sisa waktu timer pembicara (ms); negatif bila sudah lewat. */
export function speakerRemaining(show: ShowState, now: number): number {
  return show.speakerEndsAt !== null ? show.speakerEndsAt - now : show.speakerRemainingMs
}

/** Pengaturan tayangan yang ikut disimpan di preset acara. */
export function toPresetShowSettings(show: ShowState): PresetShowSettings {
  return {
    tickerText: show.tickerText,
    tickerSpeed: show.tickerSpeed,
    countdownLabel: show.countdownLabel,
    speakerDurationMs: show.speakerDurationMs,
    speakerShowOnOutput: show.speakerShowOnOutput,
    blankMode: show.blankMode,
  }
}

/**
 * Terapkan pengaturan dari preset. Saklar fitur tetap milik pengguna; status tayang
 * (blank, teks tampil, hitung mundur, timer berjalan) selalu dimulai dari awal.
 */
export function applyPresetShowSettings(
  show: ShowState,
  settings: PresetShowSettings | undefined,
): ShowState {
  const base = defaultShowState()
  const duration = settings?.speakerDurationMs ?? show.speakerDurationMs
  return {
    ...show,
    tickerText: settings?.tickerText ?? show.tickerText,
    tickerSpeed: settings?.tickerSpeed ?? show.tickerSpeed,
    countdownLabel: settings?.countdownLabel ?? show.countdownLabel,
    speakerDurationMs: duration,
    speakerShowOnOutput: settings?.speakerShowOnOutput ?? show.speakerShowOnOutput,
    blankMode: settings?.blankMode ?? show.blankMode,
    blank: base.blank,
    freeze: base.freeze,
    tickerVisible: false,
    countdownEndsAt: null,
    speakerEndsAt: null,
    speakerRemainingMs: duration,
  }
}

/** Lapisan yang dikirim ke layar output; fitur yang tidak aktif tidak pernah tampil. */
export function deriveOverlay(show: ShowState): OverlayDto {
  const { features } = show
  const tickerText = show.tickerText.trim()
  return {
    blank: features.blankFreeze && show.blank ? { mode: show.blankMode } : null,
    freeze: features.blankFreeze && show.freeze,
    ticker:
      features.ticker && show.tickerVisible && tickerText
        ? { text: tickerText, speed: show.tickerSpeed }
        : null,
    countdown:
      features.countdown && show.countdownEndsAt !== null
        ? { label: show.countdownLabel.trim(), endsAt: show.countdownEndsAt }
        : null,
    speakerTimer:
      features.speakerTimer && show.speakerShowOnOutput
        ? { endsAt: show.speakerEndsAt, remainingMs: show.speakerRemainingMs }
        : null,
  }
}

export function deriveShowStatus(show: ShowState): ShowStatusDto {
  return {
    features: { ...show.features },
    blank: show.blank,
    freeze: show.freeze,
    tickerVisible: show.tickerVisible,
    tickerText: show.tickerText.trim(),
    countdownEndsAt: show.countdownEndsAt,
    speaker: {
      endsAt: show.speakerEndsAt,
      remainingMs: show.speakerRemainingMs,
      durationMs: show.speakerDurationMs,
    },
  }
}

/** Format mm:ss (atau h:mm:ss); nilai negatif diberi tanda minus. */
export function formatClock(ms: number): string {
  const negative = ms < 0
  const totalSeconds = Math.ceil(Math.abs(ms) / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m)
  const body = `${h > 0 ? `${h}:` : ''}${mm.padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return negative && totalSeconds > 0 ? `-${body}` : body
}
