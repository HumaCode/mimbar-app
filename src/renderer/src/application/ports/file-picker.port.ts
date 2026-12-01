import type { AudioTrack } from '../../domain/entities/audio-channel'
import type { MediaSource } from '../../domain/value-objects/media-source'

export interface FilePickerPort {
  pickMedia(): Promise<MediaSource | null>
  pickAudio(): Promise<AudioTrack | null>
  pickAudioList?(): Promise<AudioTrack[]>
}
