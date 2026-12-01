import type { LayoutMode } from '../services/layout-calculator'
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
  layoutMode?: LayoutMode
  slots: PresetSlotSnapshot[]
  audioChannel: {
    track?: {
      fileName: string
      location: string
    }
    playlist?: Array<{
      fileName: string
      location: string
    }>
    currentTrackIndex?: number
    volume: number
    loop: boolean
  }
  missingFiles?: string[]
}
