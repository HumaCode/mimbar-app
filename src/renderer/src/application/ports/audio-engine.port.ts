import type { AudioTrack } from '../../domain/entities/audio-channel'

export interface AudioEnginePort {
  loadTrack?(track: AudioTrack): Promise<void> | void
  setSlotVolume(slotId: string, volume: number): void
  setSlotAudioDevice?(slotId: string, deviceId?: string): Promise<void> | void
  setChannelVolume(volume: number): void
  setChannelAudioDevice?(deviceId?: string): Promise<void> | void
  playChannel(loop?: boolean): Promise<void> | void
  pauseChannel(): void
  setChannelLoop?(loop: boolean): void
}
