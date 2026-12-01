import { MinimumSlotRequiredError, SlotLimitReachedError, SlotNotFoundError } from '../errors'
import { MediaSource } from '../value-objects/media-source'
import { SlotId } from '../value-objects/slot-id'
import { Volume } from '../value-objects/volume'
import { AudioChannel, type AudioTrack } from './audio-channel'
import { Slot } from './slot'

export const MIN_SLOTS = 1
export const MAX_SLOTS = 6

export interface StageProps {
  slots: Slot[]
  selectedSlotId?: SlotId
  audioChannel?: AudioChannel
  outputOpen?: boolean
}

export class Stage {
  readonly slots: readonly Slot[]
  readonly selectedSlotId: SlotId
  readonly audioChannel: AudioChannel
  readonly outputOpen: boolean

  private constructor(props: {
    slots: readonly Slot[]
    selectedSlotId: SlotId
    audioChannel: AudioChannel
    outputOpen: boolean
  }) {
    this.slots = props.slots
    this.selectedSlotId = props.selectedSlotId
    this.audioChannel = props.audioChannel
    this.outputOpen = props.outputOpen
  }

  static create(props?: Partial<StageProps>): Stage {
    const initialSlots =
      props?.slots && props.slots.length > 0
        ? props.slots
        : [Slot.create({ id: SlotId.create('slot-1'), name: 'Materi 1' })]

    if (initialSlots.length < MIN_SLOTS) {
      throw new MinimumSlotRequiredError(MIN_SLOTS)
    }
    if (initialSlots.length > MAX_SLOTS) {
      throw new SlotLimitReachedError(MAX_SLOTS)
    }

    const selectedExists =
      props?.selectedSlotId && initialSlots.some((slot) => slot.id.equals(props.selectedSlotId!))

    return new Stage({
      slots: Object.freeze([...initialSlots]),
      selectedSlotId: selectedExists ? props!.selectedSlotId! : initialSlots[0].id,
      audioChannel: props?.audioChannel ?? AudioChannel.create(),
      outputOpen: props?.outputOpen ?? false,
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
    return new Stage({
      slots: this.slots,
      selectedSlotId: id,
      audioChannel: this.audioChannel,
      outputOpen: this.outputOpen,
    })
  }

  addSlot(slot?: Slot): Stage {
    if (this.slots.length >= MAX_SLOTS) {
      throw new SlotLimitReachedError(MAX_SLOTS)
    }

    const nextSlot = slot ?? this.createNextDefaultSlot()
    return new Stage({
      slots: Object.freeze([...this.slots, nextSlot]),
      selectedSlotId: nextSlot.id,
      audioChannel: this.audioChannel,
      outputOpen: this.outputOpen,
    })
  }

  removeSlot(id: SlotId): Stage {
    this.getSlot(id)
    if (this.slots.length <= MIN_SLOTS) {
      throw new MinimumSlotRequiredError(MIN_SLOTS)
    }

    const remaining = this.slots.filter((slot) => !slot.id.equals(id))
    const nextSelected = this.selectedSlotId.equals(id) ? remaining[0].id : this.selectedSlotId

    return new Stage({
      slots: Object.freeze(remaining),
      selectedSlotId: nextSelected,
      audioChannel: this.audioChannel,
      outputOpen: this.outputOpen,
    })
  }

  renameSlot(id: SlotId, name: string): Stage {
    return this.mapSlot(id, (slot) => slot.rename(name))
  }

  toggleSlot(id: SlotId): Stage {
    return this.mapSlot(id, (slot) => slot.toggle())
  }

  setSlotVolume(id: SlotId, volume: Volume): Stage {
    return this.mapSlot(id, (slot) => slot.setVolume(volume))
  }

  assignMedia(id: SlotId, media: MediaSource): Stage {
    return this.mapSlot(id, (slot) => slot.assignMedia(media))
  }

  setSlotPdfPage(id: SlotId, page: number): Stage {
    return this.mapSlot(id, (slot) => slot.setPage(page))
  }

  updateSlotPdfTotalPages(id: SlotId, totalPages: number): Stage {
    return this.mapSlot(id, (slot) => slot.updateMediaTotalPages(totalPages))
  }

  assignAudioTrack(track: AudioTrack): Stage {
    return this.withAudioChannel(this.audioChannel.assignTrack(track))
  }

  playAudio(): Stage {
    return this.withAudioChannel(this.audioChannel.play())
  }

  pauseAudio(): Stage {
    return this.withAudioChannel(this.audioChannel.pause())
  }

  setAudioVolume(volume: Volume): Stage {
    return this.withAudioChannel(this.audioChannel.setVolume(volume))
  }

  setAudioLoop(loop: boolean): Stage {
    return this.withAudioChannel(this.audioChannel.setLoop(loop))
  }

  openOutput(): Stage {
    return new Stage({
      slots: this.slots,
      selectedSlotId: this.selectedSlotId,
      audioChannel: this.audioChannel,
      outputOpen: true,
    })
  }

  closeOutput(): Stage {
    return new Stage({
      slots: this.slots,
      selectedSlotId: this.selectedSlotId,
      audioChannel: this.audioChannel,
      outputOpen: false,
    })
  }

  private mapSlot(id: SlotId, transform: (slot: Slot) => Slot): Stage {
    this.getSlot(id)
    const updated = this.slots.map((slot) => (slot.id.equals(id) ? transform(slot) : slot))
    return new Stage({
      slots: Object.freeze(updated),
      selectedSlotId: this.selectedSlotId,
      audioChannel: this.audioChannel,
      outputOpen: this.outputOpen,
    })
  }

  private withAudioChannel(audioChannel: AudioChannel): Stage {
    return new Stage({
      slots: this.slots,
      selectedSlotId: this.selectedSlotId,
      audioChannel,
      outputOpen: this.outputOpen,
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
      name: `Materi ${index}`,
    })
  }
}
