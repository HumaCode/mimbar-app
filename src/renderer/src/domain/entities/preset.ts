import type { MediaType } from '../value-objects/media-source'

export interface PresetSlotSnapshot {
  id: string
  name: string
  active: boolean
  volume: number
  page: number
  media?: {
    type: MediaType
    fileName: string
    location: string
    totalPages?: number
  }
}

export interface Preset {
  id: string
  name: string
  updatedAt: string
  slots: PresetSlotSnapshot[]
  audioChannel: {
    track?: {
      fileName: string
      location: string
    }
    volume: number
    loop: boolean
  }
}

