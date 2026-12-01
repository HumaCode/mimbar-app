import type { Stage } from '../../domain/entities/stage'
import type { LayoutCalculator, StageLayout } from '../../domain/services/layout-calculator'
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
  media?: MediaSourceDto
}

export interface AudioChannelDto {
  track?: {
    fileName: string
    location: string
  }
  playing: boolean
  volume: number
  loop: boolean
}

export interface StageDto {
  slots: SlotDto[]
  selectedSlotId: string
  audioChannel: AudioChannelDto
  outputOpen: boolean
  layout: StageLayout
}

export function toStageDto(stage: Stage, layoutCalculator: LayoutCalculator): StageDto {
  return {
    slots: stage.slots.map((slot) => ({
      id: slot.id.value,
      name: slot.name,
      active: slot.active,
      volume: slot.volume.value,
      page: slot.page,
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
    audioChannel: {
      track: stage.audioChannel.track ? { ...stage.audioChannel.track } : undefined,
      playing: stage.audioChannel.playing,
      volume: stage.audioChannel.volume.value,
      loop: stage.audioChannel.loop,
    },
    outputOpen: stage.outputOpen,
    layout: layoutCalculator.calculate(stage.activeSlots),
  }
}

