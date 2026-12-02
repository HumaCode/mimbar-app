import { access } from 'node:fs/promises'
import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-contract'
import { fromMediaUrl, mediaPathRegistry } from '../infrastructure/media-protocol'
import { PresetFileStore } from '../infrastructure/preset-file-store'

async function resolveAndValidateLocation(
  location: string,
  fileName: string,
  missingFiles: string[],
): Promise<string | null> {
  if (location.startsWith('youtube:')) {
    return location
  }
  const localPath = location.startsWith('media://') ? fromMediaUrl(location) : location
  if (!localPath) {
    missingFiles.push(fileName)
    return null
  }

  try {
    await access(localPath)
    return mediaPathRegistry.authorize(localPath)
  } catch {
    missingFiles.push(`${fileName} (${localPath})`)
    return null
  }
}

export function registerPresetHandlers(store: PresetFileStore): void {
  ipcMain.handle(IPC_CHANNELS.PRESET_LIST, () => store.list())
  ipcMain.handle(IPC_CHANNELS.PRESET_SAVE, (_event, preset: unknown) => store.save(preset))
  ipcMain.handle(IPC_CHANNELS.PRESET_LOAD, async (_event, id: string) => {
    const preset = await store.load(id)
    if (!preset) return null

    const missingFiles: string[] = []

    for (const slot of preset.slots) {
      if (!slot.media?.location) continue
      const authorized = await resolveAndValidateLocation(
        slot.media.location,
        slot.media.fileName,
        missingFiles,
      )
      if (authorized) {
        slot.media.location = authorized
      } else {
        slot.media = undefined
        slot.active = false
      }
    }

    if (preset.audioChannel.playlist && preset.audioChannel.playlist.length > 0) {
      const validPlaylist: Array<{ fileName: string; location: string }> = []
      for (const track of preset.audioChannel.playlist) {
        const authorized = await resolveAndValidateLocation(
          track.location,
          track.fileName,
          missingFiles,
        )
        if (authorized) {
          validPlaylist.push({ fileName: track.fileName, location: authorized })
        }
      }
      preset.audioChannel.playlist = validPlaylist
      preset.audioChannel.track = validPlaylist[0]
    } else if (preset.audioChannel.track) {
      const authorized = await resolveAndValidateLocation(
        preset.audioChannel.track.location,
        preset.audioChannel.track.fileName,
        missingFiles,
      )
      if (authorized) {
        preset.audioChannel.track.location = authorized
      } else {
        preset.audioChannel.track = undefined
      }
    }

    return {
      ...preset,
      missingFiles,
    }
  })
  ipcMain.handle(IPC_CHANNELS.PRESET_REMOVE, (_event, id: string) => store.remove(id))
}
