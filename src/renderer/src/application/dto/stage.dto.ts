import type { SlotFitMode, SlotRotation } from '../../domain/entities/slot'
import type { Stage } from '../../domain/entities/stage'
import type {
  LayoutCalculator,
  LayoutMode,
  StageLayout,
} from '../../domain/services/layout-calculator'
import type { MediaType } from '../../domain/value-objects/media-source'

export interface MediaSourceDto {
  type: MediaType
  fileName: string
  location: string
  totalPages?: number
}

export interface SlotDto {
  id: string
  name: string
  active: boolean
  volume: number
  page: number
  zoom: number
  rotation: SlotRotation
  fitMode: SlotFitMode
  videoPaused: boolean
  videoAutoplay: boolean
  audioDeviceId?: string
  scrollLeftRatio?: number
  scrollTopRatio?: number
  videoSeek?: {
    time: number
    seq: number
  }
  media?: MediaSourceDto
}

export interface AudioChannelDto {
  track?: {
    fileName: string
    location: string
  }
  playlist: Array<{
    fileName: string
    location: string
  }>
  currentTrackIndex: number
  playing: boolean
  volume: number
  loop: boolean
}

/** Lapisan tayangan di atas materi (teks berjalan, hitung mundur, timer, blank/freeze). */
export interface OverlayDto {
  /** Layar dikosongkan; 'black' menutup semuanya, 'background' menampilkan latar/banner. */
  blank: { mode: 'black' | 'background' } | null
  /** Output menahan tampilan materi terakhir. */
  freeze: boolean
  ticker: { text: string; speed: 'slow' | 'normal' | 'fast' } | null
  countdown: { label: string; endsAt: number } | null
  /** Timer pembicara yang ditampilkan di output; endsAt null berarti sedang dijeda. */
  speakerTimer: { endsAt: number | null; remainingMs: number } | null
}

/** Status fitur tayangan untuk remote HP (termasuk yang tidak sedang tampil di output). */
export interface ShowStatusDto {
  features: { ticker: boolean; countdown: boolean; speakerTimer: boolean; blankFreeze: boolean }
  blank: boolean
  freeze: boolean
  tickerVisible: boolean
  tickerText: string
  countdownEndsAt: number | null
  speaker: { endsAt: number | null; remainingMs: number; durationMs: number }
}

/** Posisi susunan acara (rundown) untuk remote HP. */
export interface RundownStatusDto {
  total: number
  /** -1 bila belum dimulai. */
  index: number
  current: { title: string; durationMin: number | null } | null
  next: { title: string } | null
}

export interface StageDto {
  slots: SlotDto[]
  selectedSlotId: string
  spotlightSlotId: string
  audioChannel: AudioChannelDto
  outputOpen: boolean
  layoutMode: LayoutMode
  layout: StageLayout
  desktopBackgroundUrl?: string | null
  overlay?: OverlayDto
  showStatus?: ShowStatusDto
  rundown?: RundownStatusDto
}

export function toStageDto(stage: Stage, layoutCalculator: LayoutCalculator): StageDto {
  return {
    slots: stage.slots.map((slot) => ({
      id: slot.id.value,
      name: slot.name,
      active: slot.active,
      volume: slot.volume.value,
      page: slot.page,
      zoom: slot.zoom,
      rotation: slot.rotation,
      fitMode: slot.fitMode,
      videoPaused: slot.videoPaused,
      videoAutoplay: slot.videoAutoplay,
      audioDeviceId: slot.audioDeviceId,
      media: slot.media
        ? {
            type: slot.media.type,
            fileName: slot.media.fileName,
            location: slot.media.location,
            totalPages: slot.media.totalPages,
          }
        : undefined,
    })),
    selectedSlotId: stage.selectedSlotId.value,
    spotlightSlotId: stage.spotlightSlotId.value,
    audioChannel: {
      track: stage.audioChannel.track ? { ...stage.audioChannel.track } : undefined,
      playlist: stage.audioChannel.playlist.map((track) => ({ ...track })),
      currentTrackIndex: stage.audioChannel.currentTrackIndex,
      playing: stage.audioChannel.playing,
      volume: stage.audioChannel.volume.value,
      loop: stage.audioChannel.loop,
    },
    outputOpen: stage.outputOpen,
    layoutMode: stage.layoutMode,
    layout: layoutCalculator.calculate(
      stage.activeSlots,
      stage.layoutMode,
      stage.spotlightSlotId.value,
    ),
  }
}
