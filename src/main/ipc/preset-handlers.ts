import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-contract'
import { mediaPathRegistry } from '../infrastructure/media-protocol'
import { PresetFileStore } from '../infrastructure/preset-file-store'

export function registerPresetHandlers(store: PresetFileStore): void {
  ipcMain.handle(IPC_CHANNELS.PRESET_LIST, () => store.list())
  ipcMain.handle(IPC_CHANNELS.PRESET_SAVE, (_event, preset: unknown) => store.save(preset))
  ipcMain.handle(IPC_CHANNELS.PRESET_LOAD, async (_event, id: string) => {
    const preset = await store.load(id)
    if (!preset) return null

    // Izinkan ulang path media & audio dari preset agar dapat diputar lewat protokol media://
    for (const slot of preset.slots) {
      if (slot.media?.location.startsWith('media://')) continue
      if (slot.media?.location) {
        slot.media.location = mediaPathRegistry.authorize(slot.media.location)
      }
    }
    if (preset.audioChannel.track && !preset.audioChannel.track.location.startsWith('media://')) {
      preset.audioChannel.track.location = mediaPathRegistry.authorize(
        preset.audioChannel.track.location,
      )
    }

    return preset
  })
  ipcMain.handle(IPC_CHANNELS.PRESET_REMOVE, (_event, id: string) => store.remove(id))
}

