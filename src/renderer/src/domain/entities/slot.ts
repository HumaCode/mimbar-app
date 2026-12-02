import { EmptySlotNameError, InvalidPdfPageError } from '../errors'
import { MediaSource } from '../value-objects/media-source'
import { SlotId } from '../value-objects/slot-id'
import { Volume } from '../value-objects/volume'

export type SlotRotation = 0 | 90 | 180 | 270
export type SlotFitMode = 'page' | 'width'

export const MIN_SLOT_ZOOM = 0.5
export const MAX_SLOT_ZOOM = 3

export interface SlotProps {
  id: SlotId
  name: string
  active?: boolean
  volume?: Volume
  media?: MediaSource
  page?: number
  zoom?: number
  rotation?: SlotRotation
  fitMode?: SlotFitMode
  videoPaused?: boolean
  videoAutoplay?: boolean
  audioDeviceId?: string
}

export class Slot {
  readonly id: SlotId
  readonly name: string
  readonly active: boolean
  readonly volume: Volume
  readonly media?: MediaSource
  readonly page: number
  readonly zoom: number
  readonly rotation: SlotRotation
  readonly fitMode: SlotFitMode
  readonly videoPaused: boolean
  readonly videoAutoplay: boolean
  readonly audioDeviceId?: string

  private constructor(
    props: Required<Omit<SlotProps, 'media' | 'audioDeviceId'>> & {
      media?: MediaSource
      audioDeviceId?: string
    },
  ) {
    this.id = props.id
    this.name = props.name
    this.active = props.active
    this.volume = props.volume
    this.media = props.media
    this.page = props.page
    this.zoom = props.zoom
    this.rotation = props.rotation
    this.fitMode = props.fitMode
    this.videoPaused = props.videoPaused
    this.videoAutoplay = props.videoAutoplay
    this.audioDeviceId = props.audioDeviceId
  }

  static create(props: SlotProps): Slot {
    const trimmedName = props.name.trim()
    if (!trimmedName) {
      throw new EmptySlotNameError()
    }

    const page = props.page ?? 1
    if (!Number.isInteger(page) || page < 1) {
      throw new InvalidPdfPageError(page, props.media?.totalPages)
    }

    const totalPages = props.media?.totalPages
    if (totalPages !== undefined && page > totalPages) {
      throw new InvalidPdfPageError(page, totalPages)
    }

    const zoom = clampZoom(props.zoom ?? 1)
    const rotation = normalizeRotation(props.rotation ?? 0)
    const fitMode = props.fitMode ?? 'page'
    const videoAutoplay = props.videoAutoplay ?? false

    return new Slot({
      id: props.id,
      name: trimmedName,
      active: props.active ?? false,
      volume: props.volume ?? Volume.default(),
      media: props.media,
      page,
      zoom,
      rotation,
      fitMode,
      videoPaused: props.videoPaused ?? (props.media?.type === 'video' ? !videoAutoplay : false),
      videoAutoplay,
      audioDeviceId: props.audioDeviceId,
    })
  }

  rename(newName: string): Slot {
    return this.clone({ name: newName })
  }

  toggle(): Slot {
    return this.setActive(!this.active)
  }

  setActive(active: boolean): Slot {
    if (this.media?.type === 'video') {
      return this.clone({
        active,
        videoPaused: active ? !this.videoAutoplay : true,
      })
    }
    return this.clone({ active })
  }

  setVolume(volume: Volume): Slot {
    return this.clone({ volume })
  }

  setAudioDeviceId(audioDeviceId?: string): Slot {
    return this.clone({ audioDeviceId: audioDeviceId || undefined })
  }

  setZoom(zoom: number): Slot {
    return this.clone({ zoom: clampZoom(zoom) })
  }

  rotateClockwise(): Slot {
    const next = ((this.rotation + 90) % 360) as SlotRotation
    return this.clone({ rotation: next })
  }

  setFitMode(fitMode: SlotFitMode): Slot {
    return this.clone({ fitMode })
  }

  toggleVideoPaused(): Slot {
    return this.clone({ videoPaused: !this.videoPaused })
  }

  setVideoPaused(videoPaused: boolean): Slot {
    return this.clone({ videoPaused })
  }

  toggleVideoAutoplay(): Slot {
    const nextAutoplay = !this.videoAutoplay
    if (this.media?.type === 'video' && this.active && nextAutoplay) {
      return this.clone({ videoAutoplay: nextAutoplay, videoPaused: false })
    }
    return this.clone({ videoAutoplay: nextAutoplay })
  }

  resetView(): Slot {
    return this.clone({ zoom: 1, rotation: 0, fitMode: 'page' })
  }

  assignMedia(media: MediaSource): Slot {
    return this.clone({
      media,
      page: 1,
      zoom: 1,
      rotation: 0,
      fitMode: 'page',
      videoPaused: media.type === 'video' ? !this.videoAutoplay : false,
    })
  }

  clearMedia(): Slot {
    return this.clone({
      active: false,
      media: undefined,
      page: 1,
      zoom: 1,
      rotation: 0,
      fitMode: 'page',
      videoPaused: false,
    })
  }

  setPage(page: number): Slot {
    if (!Number.isInteger(page) || page < 1) {
      throw new InvalidPdfPageError(page, this.media?.totalPages)
    }
    const totalPages = this.media?.totalPages
    if (totalPages !== undefined && page > totalPages) {
      throw new InvalidPdfPageError(page, totalPages)
    }
    return this.clone({ page })
  }

  updateMediaTotalPages(totalPages: number): Slot {
    if (!this.media || this.media.type !== 'pdf') {
      return this
    }
    const updatedMedia = this.media.withTotalPages(totalPages)
    const clampedPage = Math.min(this.page, updatedMedia.totalPages ?? this.page)
    return this.clone({ media: updatedMedia, page: clampedPage })
  }

  private clone(overrides: Partial<SlotProps>): Slot {
    return Slot.create({
      id: overrides.id ?? this.id,
      name: overrides.name ?? this.name,
      active: overrides.active ?? this.active,
      volume: overrides.volume ?? this.volume,
      media: 'media' in overrides ? overrides.media : this.media,
      page: overrides.page ?? this.page,
      zoom: overrides.zoom ?? this.zoom,
      rotation: overrides.rotation ?? this.rotation,
      fitMode: overrides.fitMode ?? this.fitMode,
      videoPaused: overrides.videoPaused ?? this.videoPaused,
      videoAutoplay: overrides.videoAutoplay ?? this.videoAutoplay,
      audioDeviceId: 'audioDeviceId' in overrides ? overrides.audioDeviceId : this.audioDeviceId,
    })
  }
}

function clampZoom(raw: number): number {
  if (!Number.isFinite(raw)) return 1
  const rounded = Math.round(raw * 100) / 100
  return Math.min(MAX_SLOT_ZOOM, Math.max(MIN_SLOT_ZOOM, rounded))
}

function normalizeRotation(raw: number): SlotRotation {
  const normalized = (((Math.round(raw / 90) * 90) % 360) + 360) % 360
  if (normalized === 90 || normalized === 180 || normalized === 270) {
    return normalized
  }
  return 0
}
