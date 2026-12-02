import type { AudioTrack } from '../../domain/entities/audio-channel'

export interface AudioEnginePort {
  loadTrack?(track: AudioTrack): Promise<void> | void
  setSlotVolume(slotId: string, volume: number): void
  setSlotAudioDevice?(slotId: string, deviceId?: string): Promise<void> | void
  setChannelVolume(volume: number): void
  setChannelAudioDevice?(deviceId?: string): Promise<void> | void
  playChannel(loop?: boolean): Promise<void> | void
  pauseChannel(): void
  stopChannel?(): void
  setChannelLoop?(loop: boolean): void
  seekChannel?(timeSeconds: number): void
  setOnChannelProgress?(callback: ((currentTime: number, duration: number) => void) | null): void
  setOnChannelError?(callback: ((message: string) => void) | null): void
}
