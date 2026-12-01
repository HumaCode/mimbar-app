export interface PickedMediaResult {
  fileName: string
  location: string
  mediaType: 'video' | 'image' | 'pdf'
}

export interface PickedAudioResult {
  fileName: string
  location: string
}

export const IPC_CHANNELS = {
  APP_GET_VERSION: 'app:get-version',
  DIALOG_PICK_MEDIA: 'dialog:pick-media',
  DIALOG_PICK_AUDIO: 'dialog:pick-audio',
  DIALOG_PICK_AUDIO_LIST: 'dialog:pick-audio-list',
  PRESET_LIST: 'preset:list',
  PRESET_SAVE: 'preset:save',
  PRESET_LOAD: 'preset:load',
  PRESET_REMOVE: 'preset:remove',
} as const

export interface MimbarApi {
  getAppVersion: () => Promise<string>
  pickMedia: () => Promise<PickedMediaResult | null>
  pickAudio: () => Promise<PickedAudioResult | null>
  pickAudioList: () => Promise<PickedAudioResult[]>
  listPresets: () => Promise<unknown[]>
  savePreset: (preset: unknown) => Promise<void>
  loadPreset: (id: string) => Promise<unknown | null>
  removePreset: (id: string) => Promise<void>
}
