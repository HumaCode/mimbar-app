import {
  toStageDto,
  type OverlayDto,
  type RundownStatusDto,
  type ShowStatusDto,
  type StageDto,
} from '../../application/dto/stage.dto'
import type { Stage } from '../../domain/entities/stage'
import type { LayoutCalculator } from '../../domain/services/layout-calculator'

export const CUSTOM_BG_STORAGE_KEY = 'mimbar:custom-background-url'

export function readStoredCustomBackground(): string | null {
  // Di aplikasi desktop latar disimpan oleh proses main (lihat getCustomBackground),
  // karena URL media:// dari sesi sebelumnya tidak lagi diizinkan setelah restart.
  if (typeof window !== 'undefined' && window.mimbarApi) return null
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(CUSTOM_BG_STORAGE_KEY) : null
  } catch {
    return null
  }
}

export function formatStoreError(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Terjadi kesalahan yang tidak diketahui.'
}

export function syncExternalOutput(nextDto: StageDto): void {
  if (typeof window !== 'undefined' && window.mimbarApi) {
    const isOutputMode = new URLSearchParams(window.location.search).get('mode') === 'output'
    if (isOutputMode) return
    window.mimbarApi.syncOutputState(nextDto)
  }
}

export function buildStageDtoWithEphemeral(params: {
  stage: Stage
  layoutCalculator: LayoutCalculator
  customBg: string | null
  wallpaperBg: string | null
  slotScrollPositions: Record<string, { leftRatio: number; topRatio: number }>
  slotVideoSeeks: Record<string, { time: number; seq: number }>
  overlay?: OverlayDto
  showStatus?: ShowStatusDto
  rundown?: RundownStatusDto
}): StageDto {
  const base = toStageDto(params.stage, params.layoutCalculator)
  return {
    ...base,
    slots: base.slots.map((slot) => {
      const scroll = params.slotScrollPositions[slot.id]
      const videoSeek = params.slotVideoSeeks[slot.id]
      if (!scroll && !videoSeek) return slot
      return {
        ...slot,
        ...(scroll
          ? {
              scrollLeftRatio: scroll.leftRatio,
              scrollTopRatio: scroll.topRatio,
            }
          : {}),
        ...(videoSeek ? { videoSeek } : {}),
      }
    }),
    desktopBackgroundUrl: params.customBg ?? params.wallpaperBg ?? null,
    overlay: params.overlay,
    showStatus: params.showStatus,
    rundown: params.rundown,
  }
}

export function pickBrowserBackgroundImage(): Promise<string | null> {
  if (typeof document === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*,video/mp4,video/webm'
    input.style.display = 'none'

    let settled = false
    const finish = (value: string | null) => {
      if (settled) return
      settled = true
      input.remove()
      resolve(value)
    }

    input.addEventListener('change', () => {
      const file = input.files?.[0]
      if (!file) {
        finish(null)
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        finish(typeof reader.result === 'string' ? reader.result : null)
      }
      reader.onerror = () => finish(null)
      reader.readAsDataURL(file)
    })

    window.addEventListener(
      'focus',
      () => {
        window.setTimeout(() => {
          if (!settled && !input.files?.length) {
            finish(null)
          }
        }, 300)
      },
      { once: true },
    )

    document.body.appendChild(input)
    input.click()
  })
}
