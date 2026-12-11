import { MinimumSlotRequiredError, SlotLimitReachedError, SlotNotFoundError } from '../errors'
import type { LayoutMode } from '../services/layout-calculator'
import { MediaSource } from '../value-objects/media-source'
import { SlotId } from '../value-objects/slot-id'
import { Volume } from '../value-objects/volume'
import { AudioChannel, type AudioTrack } from './audio-channel'
import { Slot, type SlotFitMode } from './slot'

export const MIN_SLOTS = 1
export const MAX_SLOTS = 6

export interface StageProps {
  slots: Slot[]
  selectedSlotId?: SlotId
  spotlightSlotId?: SlotId
  audioChannel?: AudioChannel
  outputOpen?: boolean
  layoutMode?: LayoutMode
}

export class Stage {
  readonly slots: readonly Slot[]
  readonly selectedSlotId: SlotId
  readonly spotlightSlotId: SlotId
  readonly audioChannel: AudioChannel
  readonly outputOpen: boolean
  readonly layoutMode: LayoutMode

  private constructor(props: {
    slots: readonly Slot[]
    selectedSlotId: SlotId
    spotlightSlotId: SlotId
    audioChannel: AudioChannel
    outputOpen: boolean
    layoutMode: LayoutMode
  }) {
    this.slots = props.slots
    this.selectedSlotId = props.selectedSlotId
    this.spotlightSlotId = props.spotlightSlotId
    this.audioChannel = props.audioChannel
    this.outputOpen = props.outputOpen
    this.layoutMode = props.layoutMode
  }

  static create(props?: Partial<StageProps>): Stage {
    const initialSlots =
      props?.slots && props.slots.length > 0
        ? props.slots
        : [Slot.create({ id: SlotId.create('slot-1'), name: 'Layar 1' })]

    if (initialSlots.length < MIN_SLOTS) {
      throw new MinimumSlotRequiredError(MIN_SLOTS)
    }
    if (initialSlots.length > MAX_SLOTS) {
      throw new SlotLimitReachedError(MAX_SLOTS)
    }

    const selectedExists =
      props?.selectedSlotId && initialSlots.some((slot) => slot.id.equals(props.selectedSlotId!))
    const selectedSlotId = selectedExists ? props!.selectedSlotId! : initialSlots[0].id
    const spotlightExists =
      props?.spotlightSlotId && initialSlots.some((slot) => slot.id.equals(props.spotlightSlotId!))
    const spotlightSlotId = spotlightExists ? props!.spotlightSlotId! : initialSlots[0].id
    const layoutMode = props?.layoutMode ?? 'single'
    const normalizedSlots =
      layoutMode === 'single'
        ? enforceSingleActiveSlot(initialSlots, selectedSlotId, props?.slots === undefined)
        : initialSlots

    return new Stage({
      slots: Object.freeze([...normalizedSlots]),
      selectedSlotId,
      spotlightSlotId,
      audioChannel: props?.audioChannel ?? AudioChannel.create(),
      outputOpen: props?.outputOpen ?? false,
      layoutMode,
    })
  }

  get activeSlots(): readonly Slot[] {
    return this.slots.filter((slot) => slot.active)
  }

  getSlot(id: SlotId): Slot {
    const found = this.slots.find((slot) => slot.id.equals(id))
    if (!found) {
      throw new SlotNotFoundError(id.value)
    }
    return found
  }

  selectSlot(id: SlotId): Stage {
    this.getSlot(id)
    return this.clone({ selectedSlotId: id })
  }

  setSpotlightSlot(id: SlotId): Stage {
    this.getSlot(id)
    return this.clone({ spotlightSlotId: id })
  }

  setLayoutMode(layoutMode: LayoutMode): Stage {
    if (layoutMode === 'single') {
      const normalized = enforceSingleActiveSlot(this.slots, this.selectedSlotId, true)
      return this.clone({
        layoutMode,
        slots: Object.freeze(normalized),
      })
    }
    return this.clone({ layoutMode })
  }

  addSlot(slot?: Slot): Stage {
    if (this.slots.length >= MAX_SLOTS) {
      throw new SlotLimitReachedError(MAX_SLOTS)
    }

    const nextSlot = slot ?? this.createNextDefaultSlot()
    const baseSlots =
      this.layoutMode === 'single' && nextSlot.active
        ? this.slots.map((existing) => existing.setActive(false))
        : this.slots

    return this.clone({
      slots: Object.freeze([...baseSlots, nextSlot]),
      selectedSlotId: nextSlot.id,
    })
  }

  removeSlot(id: SlotId): Stage {
    this.getSlot(id)
    if (this.slots.length <= MIN_SLOTS) {
      throw new MinimumSlotRequiredError(MIN_SLOTS)
    }

    const remaining = this.slots.filter((slot) => !slot.id.equals(id))
    const nextSelected = this.selectedSlotId.equals(id) ? remaining[0].id : this.selectedSlotId
    const nextSpotlight = this.spotlightSlotId.equals(id) ? remaining[0].id : this.spotlightSlotId
    const finalSlots =
      this.layoutMode === 'single'
        ? enforceSingleActiveSlot(remaining, nextSelected, true)
        : remaining

    return this.clone({
      slots: Object.freeze(finalSlots),
      selectedSlotId: nextSelected,
      spotlightSlotId: nextSpotlight,
    })
  }

  renameSlot(id: SlotId, name: string): Stage {
    return this.mapSlot(id, (slot) => slot.rename(name))
  }

  toggleSlot(id: SlotId): Stage {
    this.getSlot(id)
    if (this.layoutMode === 'single') {
      const updated = this.slots.map((slot) => slot.setActive(slot.id.equals(id)))
      return this.clone({
        slots: Object.freeze(updated),
        selectedSlotId: id,
      })
    }
    return this.mapSlot(id, (slot) => slot.toggle())
  }

  setSlotVolume(id: SlotId, volume: Volume): Stage {
    return this.mapSlot(id, (slot) => slot.setVolume(volume))
  }

  setSlotAudioDevice(id: SlotId, deviceId?: string): Stage {
    return this.mapSlot(id, (slot) => slot.setAudioDeviceId(deviceId))
  }

  setSlotZoom(id: SlotId, zoom: number): Stage {
    return this.mapSlot(id, (slot) => slot.setZoom(zoom))
  }

  rotateSlotClockwise(id: SlotId): Stage {
    return this.mapSlot(id, (slot) => slot.rotateClockwise())
  }

  setSlotFitMode(id: SlotId, fitMode: SlotFitMode): Stage {
    return this.mapSlot(id, (slot) => slot.setFitMode(fitMode))
  }

  resetSlotView(id: SlotId): Stage {
    return this.mapSlot(id, (slot) => slot.resetView())
  }

  toggleSlotVideoPaused(id: SlotId): Stage {
    return this.mapSlot(id, (slot) => slot.toggleVideoPaused())
  }

  toggleSlotVideoAutoplay(id: SlotId): Stage {
    return this.mapSlot(id, (slot) => slot.toggleVideoAutoplay())
  }

  assignMedia(id: SlotId, media: MediaSource): Stage {
    return this.mapSlot(id, (slot) => slot.assignMedia(media))
  }

  /** Mengosongkan materi slot; slot tetap ada dan kembali ke status siaga. */
  clearSlotMedia(id: SlotId): Stage {
    return this.mapSlot(id, (slot) => slot.clearMedia())
  }

  setSlotPdfPage(id: SlotId, page: number): Stage {
    return this.mapSlot(id, (slot) => slot.setPage(page))
  }

  updateSlotPdfTotalPages(id: SlotId, totalPages: number): Stage {
    return this.mapSlot(id, (slot) => slot.updateMediaTotalPages(totalPages))
  }

  assignAudioTrack(track: AudioTrack): Stage {
    return this.clone({ audioChannel: this.audioChannel.assignTrack(track) })
  }

  addAudioTracks(tracks: AudioTrack[]): Stage {
    return this.clone({ audioChannel: this.audioChannel.addTracks(tracks) })
  }

  replaceAudioTrackLocation(oldLocation: string, nextTrack: AudioTrack): Stage {
    return this.clone({
      audioChannel: this.audioChannel.replaceTrackLocation(oldLocation, nextTrack),
    })
  }

  removeAudioTrack(index: number): Stage {
    return this.clone({ audioChannel: this.audioChannel.removeTrack(index) })
  }

  selectAudioTrack(index: number): Stage {
    return this.clone({ audioChannel: this.audioChannel.selectTrack(index) })
  }

  nextAudioTrack(): Stage {
    return this.clone({ audioChannel: this.audioChannel.nextTrack() })
  }

  previousAudioTrack(): Stage {
    return this.clone({ audioChannel: this.audioChannel.previousTrack() })
  }

  playAudio(): Stage {
    return this.clone({ audioChannel: this.audioChannel.play() })
  }

  pauseAudio(): Stage {
    return this.clone({ audioChannel: this.audioChannel.pause() })
  }

  setAudioVolume(volume: Volume): Stage {
    return this.clone({ audioChannel: this.audioChannel.setVolume(volume) })
  }

  setAudioLoop(loop: boolean): Stage {
    return this.clone({ audioChannel: this.audioChannel.setLoop(loop) })
  }

  openOutput(): Stage {
    return this.clone({ outputOpen: true })
  }

  closeOutput(): Stage {
    return this.clone({ outputOpen: false })
  }

  private mapSlot(id: SlotId, transform: (slot: Slot) => Slot): Stage {
    this.getSlot(id)
    const updated = this.slots.map((slot) => (slot.id.equals(id) ? transform(slot) : slot))
    return this.clone({ slots: Object.freeze(updated) })
  }

  private clone(overrides: {
    slots?: readonly Slot[]
    selectedSlotId?: SlotId
    spotlightSlotId?: SlotId
    audioChannel?: AudioChannel
    outputOpen?: boolean
    layoutMode?: LayoutMode
  }): Stage {
    return new Stage({
      slots: overrides.slots ?? this.slots,
      selectedSlotId: overrides.selectedSlotId ?? this.selectedSlotId,
      spotlightSlotId: overrides.spotlightSlotId ?? this.spotlightSlotId,
      audioChannel: overrides.audioChannel ?? this.audioChannel,
      outputOpen: overrides.outputOpen ?? this.outputOpen,
      layoutMode: overrides.layoutMode ?? this.layoutMode,
    })
  }

  private createNextDefaultSlot(): Slot {
    const existingIds = new Set(this.slots.map((slot) => slot.id.value))
    let index = this.slots.length + 1
    while (existingIds.has(`slot-${index}`)) {
      index += 1
    }
    return Slot.create({
      id: SlotId.create(`slot-${index}`),
      name: `Layar ${index}`,
    })
  }
}

function enforceSingleActiveSlot(
  slots: readonly Slot[],
  preferredId: SlotId,
  activateFallbackIfEmpty: boolean,
): Slot[] {
  const activeSlots = slots.filter((slot) => slot.active)
  if (activeSlots.length === 1) {
    return [...slots]
  }

  let winnerId: SlotId | undefined
  if (activeSlots.length > 1) {
    winnerId = activeSlots.find((slot) => slot.id.equals(preferredId))?.id ?? activeSlots[0].id
  } else if (activateFallbackIfEmpty && slots.length > 0) {
    winnerId = slots.find((slot) => slot.id.equals(preferredId))?.id ?? slots[0].id
  }

  if (!winnerId) {
    return [...slots]
  }

  return slots.map((slot) => slot.setActive(slot.id.equals(winnerId)))
}
