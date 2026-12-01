import { EmptySlotNameError, InvalidPdfPageError } from '../errors'
import { MediaSource } from '../value-objects/media-source'
import { SlotId } from '../value-objects/slot-id'
import { Volume } from '../value-objects/volume'

export interface SlotProps {
  id: SlotId
  name: string
  active?: boolean
  volume?: Volume
  media?: MediaSource
  page?: number
  audioDeviceId?: string
}

export class Slot {
  readonly id: SlotId
  readonly name: string
  readonly active: boolean
  readonly volume: Volume
  readonly media?: MediaSource
  readonly page: number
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

    return new Slot({
      id: props.id,
      name: trimmedName,
      active: props.active ?? false,
      volume: props.volume ?? Volume.default(),
      media: props.media,
      page,
      audioDeviceId: props.audioDeviceId,
    })
  }

  rename(newName: string): Slot {
    return Slot.create({
      id: this.id,
      name: newName,
      active: this.active,
      volume: this.volume,
      media: this.media,
      page: this.page,
      audioDeviceId: this.audioDeviceId,
    })
  }

  toggle(): Slot {
    return this.setActive(!this.active)
  }

  setActive(active: boolean): Slot {
    return new Slot({
      id: this.id,
      name: this.name,
      active,
      volume: this.volume,
      media: this.media,
      page: this.page,
      audioDeviceId: this.audioDeviceId,
    })
  }

  setVolume(volume: Volume): Slot {
    return new Slot({
      id: this.id,
      name: this.name,
      active: this.active,
      volume,
      media: this.media,
      page: this.page,
      audioDeviceId: this.audioDeviceId,
    })
  }

  setAudioDeviceId(audioDeviceId?: string): Slot {
    return new Slot({
      id: this.id,
      name: this.name,
      active: this.active,
      volume: this.volume,
      media: this.media,
      page: this.page,
      audioDeviceId: audioDeviceId || undefined,
    })
  }

  assignMedia(media: MediaSource): Slot {
    return Slot.create({
      id: this.id,
      name: this.name,
      active: this.active,
      volume: this.volume,
      media,
      page: 1,
      audioDeviceId: this.audioDeviceId,
    })
  }

  clearMedia(): Slot {
    return new Slot({
      id: this.id,
      name: this.name,
      active: false,
      volume: this.volume,
      media: undefined,
      page: 1,
      audioDeviceId: this.audioDeviceId,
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
    return new Slot({
      id: this.id,
      name: this.name,
      active: this.active,
      volume: this.volume,
      media: this.media,
      page,
      audioDeviceId: this.audioDeviceId,
    })
  }

  updateMediaTotalPages(totalPages: number): Slot {
    if (!this.media || this.media.type !== 'pdf') {
      return this
    }
    const updatedMedia = this.media.withTotalPages(totalPages)
    const clampedPage = Math.min(this.page, updatedMedia.totalPages ?? this.page)
    return new Slot({
      id: this.id,
      name: this.name,
      active: this.active,
      volume: this.volume,
      media: updatedMedia,
      page: clampedPage,
      audioDeviceId: this.audioDeviceId,
    })
  }
}
