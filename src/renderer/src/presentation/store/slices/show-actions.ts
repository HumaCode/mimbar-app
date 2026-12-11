import { defaultShowState, saveShowState, speakerRemaining, type ShowState } from '../show-state'
import type { StageStoreState, StoreRuntimeContext } from '../stage-store.types'

type ShowActionKeys =
  | 'setShowFeature'
  | 'toggleBlank'
  | 'setBlankMode'
  | 'toggleFreeze'
  | 'setTickerText'
  | 'setTickerSpeed'
  | 'setTickerVisible'
  | 'setCountdownLabel'
  | 'startCountdown'
  | 'adjustCountdown'
  | 'stopCountdown'
  | 'setSpeakerDuration'
  | 'startSpeakerTimer'
  | 'pauseSpeakerTimer'
  | 'resetSpeakerTimer'
  | 'adjustSpeakerTimer'
  | 'setSpeakerShowOnOutput'

const MINUTE = 60_000
const MAX_MS = 5 * 60 * MINUTE

const clampMs = (ms: number, min = 0) => Math.min(MAX_MS, Math.max(min, Math.round(ms)))

export function createShowActions(
  ctx: StoreRuntimeContext,
  now: () => number = Date.now,
): Pick<StageStoreState, ShowActionKeys> {
  const { set, get, buildDto, syncExternal } = ctx

  /** Ubah status tayangan, simpan preferensi, lalu kirim lapisan baru ke output. */
  const update = (patch: (show: ShowState) => Partial<ShowState>) => {
    const next = { ...get().show, ...patch(get().show) }
    set({ show: next })
    saveShowState(next)
    const dto = buildDto(get().stage, get().customBackgroundUrl, get().desktopWallpaperUrl)
    set({ dto })
    syncExternal(dto)
  }

  return {
    setShowFeature: (feature, enabled) =>
      update((show) => {
        const features = { ...show.features, [feature]: enabled }
        if (enabled) return { features }
        // Mematikan fitur juga menghentikan tampilannya di output.
        const reset = defaultShowState()
        switch (feature) {
          case 'ticker':
            return { features, tickerVisible: false }
          case 'countdown':
            return { features, countdownEndsAt: null }
          case 'speakerTimer':
            return {
              features,
              speakerEndsAt: null,
              speakerRemainingMs: show.speakerDurationMs,
            }
          case 'blankFreeze':
            return { features, blank: reset.blank, freeze: reset.freeze }
        }
      }),

    toggleBlank: () => update((show) => (show.features.blankFreeze ? { blank: !show.blank } : {})),
    setBlankMode: (blankMode) => update(() => ({ blankMode })),
    toggleFreeze: () =>
      update((show) => (show.features.blankFreeze ? { freeze: !show.freeze } : {})),

    setTickerText: (tickerText) => update(() => ({ tickerText: tickerText.slice(0, 500) })),
    setTickerSpeed: (tickerSpeed) => update(() => ({ tickerSpeed })),
    setTickerVisible: (tickerVisible) => update(() => ({ tickerVisible })),

    setCountdownLabel: (countdownLabel) =>
      update(() => ({ countdownLabel: countdownLabel.slice(0, 120) })),
    startCountdown: (minutes) =>
      update(() => ({ countdownEndsAt: now() + clampMs(minutes * MINUTE, 1000) })),
    adjustCountdown: (deltaMinutes) =>
      update((show) =>
        show.countdownEndsAt === null
          ? {}
          : {
              countdownEndsAt:
                now() + clampMs(show.countdownEndsAt - now() + deltaMinutes * MINUTE),
            },
      ),
    stopCountdown: () => update(() => ({ countdownEndsAt: null })),

    setSpeakerDuration: (minutes) =>
      update(() => {
        const ms = clampMs(minutes * MINUTE, MINUTE)
        return { speakerDurationMs: ms, speakerRemainingMs: ms, speakerEndsAt: null }
      }),
    startSpeakerTimer: () =>
      update((show) =>
        show.speakerEndsAt !== null ? {} : { speakerEndsAt: now() + show.speakerRemainingMs },
      ),
    pauseSpeakerTimer: () =>
      update((show) =>
        show.speakerEndsAt === null
          ? {}
          : { speakerEndsAt: null, speakerRemainingMs: show.speakerEndsAt - now() },
      ),
    resetSpeakerTimer: () =>
      update((show) => ({ speakerEndsAt: null, speakerRemainingMs: show.speakerDurationMs })),
    adjustSpeakerTimer: (deltaMinutes) =>
      update((show) => {
        const remaining = speakerRemaining(show, now()) + deltaMinutes * MINUTE
        return show.speakerEndsAt !== null
          ? { speakerEndsAt: now() + remaining }
          : { speakerRemainingMs: remaining }
      }),
    setSpeakerShowOnOutput: (speakerShowOnOutput) => update(() => ({ speakerShowOnOutput })),
  }
}
