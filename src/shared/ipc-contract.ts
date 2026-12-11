export interface PickedMediaResult {
  fileName: string
  location: string
  mediaType: 'video' | 'image' | 'pdf'
}

export interface PickedAudioResult {
  fileName: string
  location: string
}

export interface DisplayInfo {
  id: number
  label: string
  isPrimary: boolean
  bounds: {
    x: number
    y: number
    width: number
    height: number
  }
}

export interface RemoteServerStatus {
  running: boolean
  port: number
  urls: string[]
  connectedClients: number
}

export interface YouTubeTrackInfo {
  videoId: string
  title: string
}

export interface YouTubeDownloadProgressPayload {
  videoId: string
  percent: number
  stage: 'preparing' | 'downloading'
}

export interface YouTubeDownloadResultPayload {
  videoId: string
  fileName: string
  location: string
}

export interface MediaLinkProgressPayload {
  slotId: string
  stage: 'preparing' | 'downloading'
  percent: number
}

export interface ResolvedMediaLinkPayload {
  fileName: string
  location: string
  mediaType: 'video' | 'image' | 'pdf'
  isStreamingYouTube?: boolean
  videoId?: string
}

export interface DownloadedFileItemPayload {
  id: string
  fileName: string
  location: string
  category: 'materi' | 'video' | 'audio'
  mediaType: 'pdf' | 'image' | 'video' | 'audio'
  sizeBytes: number
  updatedAt: string
}

export interface DownloadedFolderPayload {
  id: string
  name: string
  kind: 'preset' | 'all'
  files: DownloadedFileItemPayload[]
}

export type RemoteCommand =
  | { type: 'selectSlot'; slotId: string }
  | { type: 'setSpotlightSlot'; slotId: string }
  | { type: 'toggleSlot'; slotId: string }
  | { type: 'setSlotVolume'; slotId: string; volume: number }
  | { type: 'stepPdfPage'; slotId: string; delta: -1 | 1 }
  | { type: 'stepSlotZoom'; slotId: string; delta: number }
  | { type: 'rotateSlot'; slotId: string }
  | { type: 'toggleSlotFitMode'; slotId: string }
  | { type: 'resetSlotView'; slotId: string }
  | { type: 'setSlotScroll'; slotId: string; leftRatio: number; topRatio: number }
  | { type: 'toggleSlotVideo'; slotId: string }
  | { type: 'toggleSlotVideoAutoplay'; slotId: string }
  | { type: 'seekSlotVideo'; slotId: string; time: number }
  | { type: 'reportSlotVideoMetrics'; slotId: string; currentTime: number; duration: number }
  | { type: 'toggleAudio' }
  | { type: 'nextAudio' }
  | { type: 'previousAudio' }
  | { type: 'setAudioVolume'; volume: number }
  | { type: 'openOutput' }
  | { type: 'closeOutput' }
  | { type: 'setLayoutMode'; mode: 'single' | 'columns' | 'grid' | 'spotlight' }
  // Fitur tayangan opsional; diabaikan bila fiturnya belum diaktifkan di Pengaturan.
  | { type: 'toggleBlank' }
  | { type: 'toggleFreeze' }
  | { type: 'speakerStart' }
  | { type: 'speakerPause' }
  | { type: 'speakerReset' }
  | { type: 'speakerAdjust'; minutes: number }
  | { type: 'countdownStart'; minutes: number }
  | { type: 'countdownAdjust'; minutes: number }
  | { type: 'countdownStop' }
  | { type: 'setTickerVisible'; visible: boolean }
  // Susunan acara (rundown)
  | { type: 'rundownNext' }
  | { type: 'rundownPrevious' }

export const IPC_CHANNELS = {
  APP_GET_VERSION: 'app:get-version',
  APP_GET_DESKTOP_WALLPAPER: 'app:get-desktop-wallpaper',
  DIALOG_PICK_MEDIA: 'dialog:pick-media',
  DIALOG_PICK_BACKGROUND: 'dialog:pick-background',
  MEDIA_AUTHORIZE_DROPPED: 'media:authorize-dropped',
  AUDIO_AUTHORIZE_DROPPED: 'audio:authorize-dropped',
  BACKGROUND_SET_DROPPED: 'background:set-dropped',
  BACKGROUND_GET: 'background:get',
  BACKGROUND_CLEAR: 'background:clear',
  DIALOG_PICK_AUDIO: 'dialog:pick-audio',
  DIALOG_PICK_AUDIO_LIST: 'dialog:pick-audio-list',
  PRESET_LIST: 'preset:list',
  PRESET_SAVE: 'preset:save',
  PRESET_LOAD: 'preset:load',
  PRESET_REMOVE: 'preset:remove',
  DISPLAY_LIST: 'display:list',
  DISPLAY_CHANGED: 'display:changed',
  OUTPUT_OPEN: 'output:open',
  OUTPUT_CLOSE: 'output:close',
  OUTPUT_CLOSED_BY_USER: 'output:closed-by-user',
  OUTPUT_GET_STATE: 'output:get-state',
  OUTPUT_SYNC_STATE: 'output:sync-state',
  OUTPUT_DISPATCH_ACTION: 'output:dispatch-action',
  REMOTE_START: 'remote:start',
  REMOTE_STOP: 'remote:stop',
  REMOTE_STATUS: 'remote:status',
  YOUTUBE_GET_INFO: 'youtube:get-info',
  YOUTUBE_DOWNLOAD_AUDIO: 'youtube:download-audio',
  YOUTUBE_DOWNLOAD_PROGRESS: 'youtube:download-progress',
  MEDIA_RESOLVE_LINK: 'media:resolve-link',
  MEDIA_DOWNLOAD_YOUTUBE_VIDEO: 'media:download-youtube-video',
  MEDIA_LINK_PROGRESS: 'media:link-progress',
  FILES_LIST_FOLDERS: 'files:list-folders',
  FILES_EXPORT: 'files:export',
  FILES_DELETE: 'files:delete',
} as const

export interface MimbarApi {
  getAppVersion: () => Promise<string>
  getDesktopWallpaper: () => Promise<string | null>
  pickMedia: () => Promise<PickedMediaResult | null>
  /** Mengizinkan file materi yang di-drag & drop dari Explorer; null bila formatnya tidak didukung. */
  authorizeDroppedMedia: (file: File) => Promise<PickedMediaResult | null>
  /** Lagu yang di-drag & drop ke Musik Latar; null bila bukan file audio. */
  authorizeDroppedAudio: (file: File) => Promise<PickedAudioResult | null>
  /** Menjadikan gambar/video yang di-drop sebagai latar output (tersimpan); null bila tak didukung. */
  setDroppedBackground: (file: File) => Promise<PickedMediaResult | null>
  /** Memilih gambar atau video latar output; pilihan disimpan dan bertahan setelah restart. */
  pickBackgroundImage: () => Promise<PickedMediaResult | null>
  getCustomBackground: () => Promise<PickedMediaResult | null>
  clearCustomBackground: () => Promise<void>
  pickAudio: () => Promise<PickedAudioResult | null>
  pickAudioList: () => Promise<PickedAudioResult[]>
  listPresets: () => Promise<unknown[]>
  savePreset: (preset: unknown) => Promise<void>
  loadPreset: (id: string) => Promise<unknown | null>
  removePreset: (id: string) => Promise<void>
  listDisplays: () => Promise<DisplayInfo[]>
  onDisplaysChanged: (callback: (displays: DisplayInfo[]) => void) => () => void
  openExternalOutput: (displayId: number) => Promise<void>
  closeExternalOutput: () => Promise<void>
  getOutputState: () => Promise<unknown | null>
  syncOutputState: (state: unknown) => void
  onOutputStateUpdate: (callback: (state: unknown) => void) => () => void
  dispatchRemoteAction: (action: RemoteCommand) => void
  onRemoteAction: (callback: (action: RemoteCommand) => void) => () => void
  onOutputClosedByUser: (callback: () => void) => () => void
  startRemoteServer: (port?: number) => Promise<RemoteServerStatus>
  stopRemoteServer: () => Promise<RemoteServerStatus>
  getRemoteStatus: () => Promise<RemoteServerStatus>
  getYouTubeInfo: (url: string) => Promise<YouTubeTrackInfo>
  downloadYouTubeAudio: (payload: {
    videoId: string
    title: string
  }) => Promise<YouTubeDownloadResultPayload>
  onYouTubeDownloadProgress: (
    callback: (progress: YouTubeDownloadProgressPayload) => void,
  ) => () => void
  resolveMediaLink: (payload: { slotId: string; url: string }) => Promise<ResolvedMediaLinkPayload>
  downloadYouTubeSlotVideo: (payload: {
    slotId: string
    videoId: string
    title: string
  }) => Promise<ResolvedMediaLinkPayload>
  onMediaLinkProgress: (callback: (progress: MediaLinkProgressPayload) => void) => () => void
  listDownloadedFolders: () => Promise<DownloadedFolderPayload[]>
  exportDownloadedFile: (location: string) => Promise<boolean>
  deleteDownloadedFile: (location: string) => Promise<boolean>
}
