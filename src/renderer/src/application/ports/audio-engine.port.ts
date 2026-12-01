import type { AudioTrack } from '../../domain/entities/audio-channel'

export interface AudioEnginePort {
  loadTrack?(track: AudioTrack): Promise<void> | void
  setSlotVolume(slotId: string, volume: number): void
  setChannelVolume(volume: number): void
  playChannel(loop?: boolean): Promise<void> | void
  pauseChannel(): void
  setChannelLoop?(loop: boolean): void
}

