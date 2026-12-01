import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type MimbarApi } from '@shared/ipc-contract'

const mimbarApi: MimbarApi = {
  getAppVersion: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),
}

contextBridge.exposeInMainWorld('mimbarApi', mimbarApi)

