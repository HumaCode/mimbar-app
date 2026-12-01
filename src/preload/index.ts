import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type MimbarApi } from '@shared/ipc-contract'

const mimbarApi: MimbarApi = {
  getAppVersion: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),
  pickMedia: () => ipcRenderer.invoke(IPC_CHANNELS.DIALOG_PICK_MEDIA),
  pickAudio: () => ipcRenderer.invoke(IPC_CHANNELS.DIALOG_PICK_AUDIO),
  pickAudioList: () => ipcRenderer.invoke(IPC_CHANNELS.DIALOG_PICK_AUDIO_LIST),
  listPresets: () => ipcRenderer.invoke(IPC_CHANNELS.PRESET_LIST),
  savePreset: (preset) => ipcRenderer.invoke(IPC_CHANNELS.PRESET_SAVE, preset),
  loadPreset: (id) => ipcRenderer.invoke(IPC_CHANNELS.PRESET_LOAD, id),
  removePreset: (id) => ipcRenderer.invoke(IPC_CHANNELS.PRESET_REMOVE, id),
}

contextBridge.exposeInMainWorld('mimbarApi', mimbarApi)
