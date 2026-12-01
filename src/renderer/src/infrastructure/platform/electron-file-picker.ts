import type { FilePickerPort } from '../../application/ports/file-picker.port'
import type { AudioTrack } from '../../domain/entities/audio-channel'
import { MediaSource } from '../../domain/value-objects/media-source'

export class ElectronFilePicker implements FilePickerPort {
  async pickMedia(): Promise<MediaSource | null> {
    if (!window.mimbarApi) {
      throw new Error('Bridge Electron (mimbarApi) tidak tersedia.')
    }
    const picked = await window.mimbarApi.pickMedia()
    if (!picked) return null

    return MediaSource.create({
      type: picked.mediaType,
      fileName: picked.fileName,
      location: picked.location,
    })
  }

  async pickAudio(): Promise<AudioTrack | null> {
    if (!window.mimbarApi) {
      throw new Error('Bridge Electron (mimbarApi) tidak tersedia.')
    }
    const picked = await window.mimbarApi.pickAudio()
    if (!picked) return null

    return {
      fileName: picked.fileName,
      location: picked.location,
    }
  }

  async pickAudioList(): Promise<AudioTrack[]> {
    if (!window.mimbarApi) {
      throw new Error('Bridge Electron (mimbarApi) tidak tersedia.')
    }
    const picked = await window.mimbarApi.pickAudioList()
    return picked.map((item) => ({
      fileName: item.fileName,
      location: item.location,
    }))
  }
}
