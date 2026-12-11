import { contextBridge, ipcRenderer, webUtils } from 'electron'
import {
  IPC_CHANNELS,
  type DisplayInfo,
  type MediaLinkProgressPayload,
  type MimbarApi,
  type RemoteCommand,
  type YouTubeDownloadProgressPayload,
} from '@shared/ipc-contract'

const mimbarApi: MimbarApi = {
  getAppVersion: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),
  getDesktopWallpaper: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_DESKTOP_WALLPAPER),
  pickMedia: () => ipcRenderer.invoke(IPC_CHANNELS.DIALOG_PICK_MEDIA),
  authorizeDroppedAudio: async (file) => {
    const filePath = webUtils.getPathForFile(file)
    if (!filePath) return null
    return ipcRenderer.invoke(IPC_CHANNELS.AUDIO_AUTHORIZE_DROPPED, filePath)
  },
  setDroppedBackground: async (file) => {
    const filePath = webUtils.getPathForFile(file)
    if (!filePath) return null
    return ipcRenderer.invoke(IPC_CHANNELS.BACKGROUND_SET_DROPPED, filePath)
  },
  authorizeDroppedMedia: async (file) => {
    const filePath = webUtils.getPathForFile(file)
    if (!filePath) return null
    return ipcRenderer.invoke(IPC_CHANNELS.MEDIA_AUTHORIZE_DROPPED, filePath)
  },
  pickBackgroundImage: () => ipcRenderer.invoke(IPC_CHANNELS.DIALOG_PICK_BACKGROUND),
  getCustomBackground: () => ipcRenderer.invoke(IPC_CHANNELS.BACKGROUND_GET),
  clearCustomBackground: () => ipcRenderer.invoke(IPC_CHANNELS.BACKGROUND_CLEAR),
  pickAudio: () => ipcRenderer.invoke(IPC_CHANNELS.DIALOG_PICK_AUDIO),
  pickAudioList: () => ipcRenderer.invoke(IPC_CHANNELS.DIALOG_PICK_AUDIO_LIST),
  listPresets: () => ipcRenderer.invoke(IPC_CHANNELS.PRESET_LIST),
  savePreset: (preset) => ipcRenderer.invoke(IPC_CHANNELS.PRESET_SAVE, preset),
  loadPreset: (id) => ipcRenderer.invoke(IPC_CHANNELS.PRESET_LOAD, id),
  removePreset: (id) => ipcRenderer.invoke(IPC_CHANNELS.PRESET_REMOVE, id),
  listDisplays: () => ipcRenderer.invoke(IPC_CHANNELS.DISPLAY_LIST),
  onDisplaysChanged: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, displays: DisplayInfo[]) =>
      callback(displays)
    ipcRenderer.on(IPC_CHANNELS.DISPLAY_CHANGED, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.DISPLAY_CHANGED, listener)
  },
  openExternalOutput: (displayId) => ipcRenderer.invoke(IPC_CHANNELS.OUTPUT_OPEN, displayId),
  closeExternalOutput: () => ipcRenderer.invoke(IPC_CHANNELS.OUTPUT_CLOSE),
  getOutputState: () => ipcRenderer.invoke(IPC_CHANNELS.OUTPUT_GET_STATE),
  syncOutputState: (state) => ipcRenderer.send(IPC_CHANNELS.OUTPUT_SYNC_STATE, state),
  onOutputStateUpdate: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, state: unknown) => callback(state)
    ipcRenderer.on(IPC_CHANNELS.OUTPUT_SYNC_STATE, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.OUTPUT_SYNC_STATE, listener)
  },
  dispatchRemoteAction: (action) => ipcRenderer.send(IPC_CHANNELS.OUTPUT_DISPATCH_ACTION, action),
  onRemoteAction: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, action: RemoteCommand) => callback(action)
    ipcRenderer.on(IPC_CHANNELS.OUTPUT_DISPATCH_ACTION, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.OUTPUT_DISPATCH_ACTION, listener)
  },
  onOutputClosedByUser: (callback) => {
    const listener = () => callback()
    ipcRenderer.on(IPC_CHANNELS.OUTPUT_CLOSED_BY_USER, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.OUTPUT_CLOSED_BY_USER, listener)
  },
  startRemoteServer: (port) => ipcRenderer.invoke(IPC_CHANNELS.REMOTE_START, port),
  stopRemoteServer: () => ipcRenderer.invoke(IPC_CHANNELS.REMOTE_STOP),
  getRemoteStatus: () => ipcRenderer.invoke(IPC_CHANNELS.REMOTE_STATUS),
  getYouTubeInfo: (url) => ipcRenderer.invoke(IPC_CHANNELS.YOUTUBE_GET_INFO, url),
  downloadYouTubeAudio: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.YOUTUBE_DOWNLOAD_AUDIO, payload),
  onYouTubeDownloadProgress: (callback) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      progress: YouTubeDownloadProgressPayload,
    ) => callback(progress)
    ipcRenderer.on(IPC_CHANNELS.YOUTUBE_DOWNLOAD_PROGRESS, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.YOUTUBE_DOWNLOAD_PROGRESS, listener)
  },
  resolveMediaLink: (payload) => ipcRenderer.invoke(IPC_CHANNELS.MEDIA_RESOLVE_LINK, payload),
  downloadYouTubeSlotVideo: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.MEDIA_DOWNLOAD_YOUTUBE_VIDEO, payload),
  onMediaLinkProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: MediaLinkProgressPayload) =>
      callback(progress)
    ipcRenderer.on(IPC_CHANNELS.MEDIA_LINK_PROGRESS, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.MEDIA_LINK_PROGRESS, listener)
  },
  listDownloadedFolders: () => ipcRenderer.invoke(IPC_CHANNELS.FILES_LIST_FOLDERS),
  exportDownloadedFile: (location) => ipcRenderer.invoke(IPC_CHANNELS.FILES_EXPORT, location),
  deleteDownloadedFile: (location) => ipcRenderer.invoke(IPC_CHANNELS.FILES_DELETE, location),
}

contextBridge.exposeInMainWorld('mimbarApi', mimbarApi)
