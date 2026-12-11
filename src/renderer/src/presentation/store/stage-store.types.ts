import type { DisplayInfo, RemoteCommand, RemoteServerStatus } from '@shared/ipc-contract'
import type { StageDto } from '../../application/dto/stage.dto'
import type { AppContainer } from '../../composition-root'
import type { Preset } from '../../domain/entities/preset'
import type { Stage } from '../../domain/entities/stage'
import type { LayoutMode } from '../../domain/services/layout-calculator'
import type { RundownItem, RundownState } from './rundown-state'
import type { BlankMode, ShowFeatures, ShowState, TickerSpeed } from './show-state'

export interface AudioDeviceOption {
  deviceId: string
  label: string
}

export interface StageStoreState {
  container: AppContainer
  stage: Stage
  dto: StageDto
  presets: Preset[]
  presetsLoading: boolean
  missingFilesWarning: string[]
  displays: DisplayInfo[]
  targetDisplayId: number | null
  displaysInitialized: boolean
  desktopWallpaperUrl: string | null
  customBackgroundUrl: string | null
  audioDevices: AudioDeviceOption[]
  channelAudioDeviceId?: string
  remoteStatus: RemoteServerStatus
  videoMetrics: Record<string, { currentTime: number; duration: number }>
  channelAudioMetrics: { currentTime: number; duration: number }
  youtubeAdding: boolean
  youtubeDownloads: Record<string, { stage: 'preparing' | 'downloading'; percent: number }>
  slotLinkTasks: Record<string, { stage: 'preparing' | 'downloading'; percent: number }>
  errorMessage: string | null
  clearError: () => void
  clearMissingFilesWarning: () => void
  selectSlot: (slotId: string) => void
  setSpotlightSlot: (slotId: string) => void
  setLayoutMode: (mode: LayoutMode) => void
  addSlot: () => void
  removeSlot: (slotId: string) => Promise<void>
  renameSlot: (slotId: string, name: string) => void
  toggleSlot: (slotId: string) => Promise<void>
  toggleSlotByIndex: (index: number) => Promise<void>
  setSlotVolume: (slotId: string, volume: number) => void
  setSlotAudioDevice: (slotId: string, deviceId?: string) => Promise<void>
  stepSelectedSlotVolume: (delta: number) => void
  assignMedia: (slotId: string) => Promise<void>
  /** Mengosongkan materi slot tanpa menghapus slotnya. */
  clearSlotMedia: (slotId: string) => Promise<void>
  /** Mengisi slot dari file yang di-drag & drop; false bila format tidak didukung. */
  assignDroppedMedia: (slotId: string, file: File) => Promise<boolean>
  assignMediaFromLink: (slotId: string, url: string) => Promise<boolean>
  downloadSlotYouTubeVideo: (slotId: string, videoId: string, title: string) => Promise<void>
  setSlotPdfTotalPages: (slotId: string, totalPages: number) => void
  changePdfPage: (slotId: string, page: number) => void
  stepPdfPage: (slotId: string, delta: -1 | 1) => void
  stepSelectedPdfPage: (delta: -1 | 1) => void
  setSlotZoom: (slotId: string, zoom: number) => void
  stepSlotZoom: (slotId: string, delta: number) => void
  stepSelectedSlotZoom: (delta: number) => void
  rotateSlotClockwise: (slotId: string) => void
  toggleSlotFitMode: (slotId: string) => void
  resetSlotView: (slotId: string) => void
  resetSelectedSlotView: () => void
  setSlotScroll: (slotId: string, leftRatio: number, topRatio: number) => void
  toggleSlotVideo: (slotId: string) => Promise<void>
  toggleSelectedSlotVideo: () => Promise<void>
  toggleSlotVideoAutoplay: (slotId: string) => void
  seekSlotVideo: (slotId: string, time: number) => void
  reportSlotVideoMetrics: (slotId: string, currentTime: number, duration: number) => void
  assignAudioTrack: () => Promise<void>
  addAudioTracks: () => Promise<void>
  /** Menambahkan lagu hasil drag & drop ke playlist; mengembalikan jumlah lagu yang masuk. */
  addDroppedAudioTracks: (files: File[]) => Promise<number>
  addYouTubeAudioTrack: (url: string, autoPlay?: boolean) => Promise<boolean>
  downloadYouTubeTrack: (videoId: string, title: string) => Promise<void>
  selectAudioTrack: (index: number) => Promise<void>
  removeAudioTrack: (index: number) => Promise<void>
  nextAudioTrack: () => Promise<void>
  previousAudioTrack: () => Promise<void>
  toggleAudioPlayback: () => Promise<void>
  setAudioVolume: (volume: number) => void
  setAudioLoop: (loop: boolean) => void
  seekAudioChannel: (time: number) => void
  setChannelAudioDevice: (deviceId?: string) => Promise<void>
  setTargetDisplayId: (displayId: number | null) => void
  refreshDisplays: () => Promise<void>
  handleDisplaysChanged: (displays: DisplayInfo[], autoOpenOnNewExternal?: boolean) => Promise<void>
  refreshDesktopWallpaper: (clearCustom?: boolean) => Promise<boolean>
  pickCustomBackground: () => Promise<void>
  /** Menjadikan gambar/video hasil drag & drop sebagai latar output. */
  setDroppedBackground: (file: File) => Promise<boolean>
  resetCustomBackground: () => void
  clearOutputBackground: () => void
  refreshAudioDevices: () => Promise<void>
  startRemoteServer: (port?: number) => Promise<void>
  stopRemoteServer: () => Promise<void>
  refreshRemoteStatus: () => Promise<void>
  openOutput: () => Promise<void>
  closeOutput: () => Promise<void>
  toggleOutput: () => Promise<void>
  refreshPresets: () => Promise<void>
  saveCurrentPreset: (name: string) => Promise<void>
  loadPresetById: (id: string) => Promise<boolean>
  deletePresetById: (id: string) => Promise<void>
  handleRemoteCommand: (command: RemoteCommand) => Promise<void>
  /** Fitur tayangan opsional (teks berjalan, hitung mundur, timer pembicara, blank/freeze). */
  show: ShowState
  setShowFeature: (feature: keyof ShowFeatures, enabled: boolean) => void
  toggleBlank: () => void
  setBlankMode: (mode: BlankMode) => void
  toggleFreeze: () => void
  setTickerText: (text: string) => void
  setTickerSpeed: (speed: TickerSpeed) => void
  setTickerVisible: (visible: boolean) => void
  setCountdownLabel: (label: string) => void
  startCountdown: (minutes: number) => void
  adjustCountdown: (deltaMinutes: number) => void
  stopCountdown: () => void
  setSpeakerDuration: (minutes: number) => void
  startSpeakerTimer: () => void
  pauseSpeakerTimer: () => void
  resetSpeakerTimer: () => void
  adjustSpeakerTimer: (deltaMinutes: number) => void
  setSpeakerShowOnOutput: (show: boolean) => void
  /** Susunan acara: daftar sesi berurutan, masing-masing bisa memuat preset. */
  rundown: RundownState
  addRundownItem: (item: Partial<Omit<RundownItem, 'id'>> & { title: string }) => void
  updateRundownItem: (id: string, patch: Partial<Omit<RundownItem, 'id'>>) => void
  removeRundownItem: (id: string) => void
  moveRundownItem: (id: string, delta: -1 | 1) => void
  clearRundown: () => void
  /** Pindah ke sesi tertentu (memuat presetnya bila ada); false bila preset gagal dimuat. */
  goToRundownItem: (index: number) => Promise<boolean>
  nextRundownItem: () => Promise<boolean>
  previousRundownItem: () => Promise<boolean>
  stopRundown: () => void
}

export type StoreSet = (
  partial:
    | Partial<StageStoreState>
    | ((state: StageStoreState) => Partial<StageStoreState> | StageStoreState),
) => void

export type StoreGet = () => StageStoreState

export interface StoreRuntimeContext {
  container: AppContainer
  set: StoreSet
  get: StoreGet
  commit: (setFn: StoreSet, nextStage: Stage) => void
  buildDto: (nextStage: Stage, customBg: string | null, wallpaperBg: string | null) => StageDto
  syncExternal: (nextDto: StageDto) => void
  slotScrollPositions: Record<string, { leftRatio: number; topRatio: number }>
  slotVideoSeeks: Record<string, { time: number; seq: number }>
  nextVideoSeekSeq: () => number
}
