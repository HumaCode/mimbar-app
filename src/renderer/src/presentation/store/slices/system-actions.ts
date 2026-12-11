import {
  closeOutput as closeOutputUseCase,
  openOutput as openOutputUseCase,
} from '../../../application/use-cases/output-window'
import {
  loadPresetWithReport,
  savePreset as savePresetUseCase,
} from '../../../application/use-cases/preset'
import { listAudioOutputDevices } from '../../../infrastructure/audio/web-audio-engine'
import {
  CUSTOM_BG_STORAGE_KEY,
  formatStoreError,
  pickBrowserBackgroundImage,
} from '../stage-store.helpers'
import type { StageStoreState, StoreRuntimeContext } from '../stage-store.types'
import type { RemoteCommand } from '@shared/ipc-contract'
import { applyPresetShowSettings, saveShowState, toPresetShowSettings } from '../show-state'

type SystemActionKeys =
  | 'setTargetDisplayId'
  | 'refreshDisplays'
  | 'handleDisplaysChanged'
  | 'refreshDesktopWallpaper'
  | 'pickCustomBackground'
  | 'setDroppedBackground'
  | 'resetCustomBackground'
  | 'clearOutputBackground'
  | 'refreshAudioDevices'
  | 'startRemoteServer'
  | 'stopRemoteServer'
  | 'refreshRemoteStatus'
  | 'openOutput'
  | 'closeOutput'
  | 'toggleOutput'
  | 'refreshPresets'
  | 'saveCurrentPreset'
  | 'loadPresetById'
  | 'deletePresetById'
  | 'handleRemoteCommand'

/** Menghapus latar kustom tersimpan (proses main di desktop, localStorage di browser). */
function forgetCustomBackground(): void {
  try {
    window.localStorage.removeItem(CUSTOM_BG_STORAGE_KEY)
  } catch {
    // Abaikan
  }
  void window.mimbarApi?.clearCustomBackground().catch(() => undefined)
}

export function createSystemActions(
  ctx: StoreRuntimeContext,
): Pick<StageStoreState, SystemActionKeys> {
  const { container, set, get, commit, buildDto, syncExternal } = ctx

  return {
    setTargetDisplayId: (displayId) => {
      const wasOpen = get().stage.outputOpen
      set({ targetDisplayId: displayId })
      if (wasOpen) {
        if (displayId === null) {
          void get()
            .closeOutput()
            .then(() => get().openOutput())
        } else {
          void get().openOutput()
        }
      }
    },

    handleDisplaysChanged: async (displays, autoOpenOnNewExternal = false) => {
      const prevDisplays = get().displays
      const prevInitialized = get().displaysInitialized
      const prevTarget = get().targetDisplayId
      const prevIds = new Set(prevDisplays.map((d) => d.id))

      const secondary = displays.find((d) => !d.isPrimary)
      const newlyAddedExternal = displays.find((d) => !d.isPrimary && !prevIds.has(d.id))
      const targetStillExists =
        prevTarget !== null && displays.some((display) => display.id === prevTarget)

      let nextTarget = targetStillExists ? prevTarget : (secondary?.id ?? null)
      if (newlyAddedExternal) {
        nextTarget = newlyAddedExternal.id
      }

      set({
        displays,
        targetDisplayId: nextTarget,
        displaysInitialized: true,
      })

      if (prevTarget !== null && !targetStillExists) {
        if (nextTarget !== null && get().stage.outputOpen) {
          await get().openOutput()
        } else if (get().stage.outputOpen) {
          await get().closeOutput()
        }
        return
      }

      const shouldAutoOpen =
        nextTarget !== null &&
        ((!prevInitialized && secondary !== undefined) ||
          (autoOpenOnNewExternal && newlyAddedExternal !== undefined))

      if (shouldAutoOpen) {
        await get().openOutput()
      }
    },

    refreshDisplays: async () => {
      if (typeof window === 'undefined' || !window.mimbarApi) return
      const displays = await window.mimbarApi.listDisplays()
      await get().handleDisplaysChanged(displays, false)
    },

    refreshDesktopWallpaper: async (clearCustom = false) => {
      if (typeof window === 'undefined' || !window.mimbarApi) return false
      const wallpaperUrl = await window.mimbarApi.getDesktopWallpaper()
      if (clearCustom) {
        await window.mimbarApi.clearCustomBackground()
        set({ customBackgroundUrl: null, desktopWallpaperUrl: wallpaperUrl })
      } else {
        const stored = await window.mimbarApi.getCustomBackground()
        set({ desktopWallpaperUrl: wallpaperUrl, customBackgroundUrl: stored?.location ?? null })
      }
      commit(set, get().stage)
      return Boolean(wallpaperUrl)
    },

    pickCustomBackground: async () => {
      if (typeof window === 'undefined') return
      let location: string | null = null
      if (window.mimbarApi) {
        const picked = await window.mimbarApi.pickBackgroundImage()
        location = picked?.location ?? null
      } else {
        location = await pickBrowserBackgroundImage()
        if (location) {
          try {
            window.localStorage.setItem(CUSTOM_BG_STORAGE_KEY, location)
          } catch {
            // Abaikan jika storage penuh (mis. video besar)
          }
        }
      }
      if (!location) return
      set({ customBackgroundUrl: location })
      commit(set, get().stage)
    },

    setDroppedBackground: async (file) => {
      if (typeof window === 'undefined' || !window.mimbarApi) {
        set({ errorMessage: 'Seret latar hanya tersedia di aplikasi desktop MIMBAR.' })
        return false
      }
      try {
        const picked = await window.mimbarApi.setDroppedBackground(file)
        if (!picked) {
          set({
            errorMessage: `"${file.name}" tidak bisa dijadikan latar. Gunakan gambar (PNG, JPG, WEBP, GIF, BMP) atau video (MP4, WEBM, MOV, M4V).`,
          })
          return false
        }
        set({ customBackgroundUrl: picked.location, errorMessage: null })
        commit(set, get().stage)
        return true
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
        return false
      }
    },

    resetCustomBackground: () => {
      forgetCustomBackground()
      set({ customBackgroundUrl: null })
      commit(set, get().stage)
    },

    clearOutputBackground: () => {
      forgetCustomBackground()
      set({ customBackgroundUrl: null, desktopWallpaperUrl: null })
      commit(set, get().stage)
    },

    refreshAudioDevices: async () => {
      const devices = await listAudioOutputDevices()
      set({ audioDevices: devices })
    },

    startRemoteServer: async (port = 4120) => {
      if (typeof window === 'undefined' || !window.mimbarApi) return
      try {
        const status = await window.mimbarApi.startRemoteServer(port)
        set({ remoteStatus: status, errorMessage: null })
        syncExternal(get().dto)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    stopRemoteServer: async () => {
      if (typeof window === 'undefined' || !window.mimbarApi) return
      const status = await window.mimbarApi.stopRemoteServer()
      set({ remoteStatus: status })
    },

    refreshRemoteStatus: async () => {
      if (typeof window === 'undefined' || !window.mimbarApi) return
      const status = await window.mimbarApi.getRemoteStatus()
      set({ remoteStatus: status })
    },

    openOutput: async () => {
      try {
        const nextStage = await openOutputUseCase(
          get().stage,
          container.outputWindow,
          get().targetDisplayId,
        )
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    closeOutput: async () => {
      try {
        const nextStage = await closeOutputUseCase(get().stage, container.outputWindow)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    toggleOutput: async () => {
      if (get().stage.outputOpen) {
        await get().closeOutput()
      } else {
        await get().openOutput()
      }
    },

    refreshPresets: async () => {
      set({ presetsLoading: true })
      try {
        const presets = await container.presetRepository.list()
        set({ presets, presetsLoading: false })
      } catch (error) {
        set({ presetsLoading: false, errorMessage: formatStoreError(error) })
      }
    },

    saveCurrentPreset: async (name) => {
      try {
        const id = `preset-${Date.now()}`
        await savePresetUseCase(
          get().stage,
          { id, name },
          container.presetRepository,
          toPresetShowSettings(get().show),
        )
        await get().refreshPresets()
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    loadPresetById: async (id) => {
      try {
        const result = await loadPresetWithReport(id, container.presetRepository)
        if (!result) {
          set({ errorMessage: 'Preset tidak ditemukan.' })
          return false
        }

        const { stage: loadedStage, missingFiles } = result
        const nextShow = applyPresetShowSettings(get().show, result.show)
        saveShowState(nextShow)
        // Set dulu agar DTO di bawah memakai pengaturan tayangan dari preset.
        set({ show: nextShow })
        container.audioEngine.setChannelVolume(loadedStage.audioChannel.volume.value)
        if (loadedStage.audioChannel.track) {
          await container.audioEngine.loadTrack?.(loadedStage.audioChannel.track)
        } else {
          container.audioEngine.pauseChannel()
        }

        for (const slot of loadedStage.slots) {
          container.audioEngine.setSlotVolume(slot.id.value, slot.volume.value)
        }

        const nextDto = buildDto(loadedStage, get().customBackgroundUrl, get().desktopWallpaperUrl)
        set({
          stage: loadedStage,
          dto: nextDto,
          missingFilesWarning: missingFiles,
          errorMessage: null,
        })
        syncExternal(nextDto)
        return true
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
        return false
      }
    },

    deletePresetById: async (id) => {
      try {
        await container.presetRepository.remove(id)
        await get().refreshPresets()
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    handleRemoteCommand: async (command) => {
      /** Perintah fitur tayangan dari remote; hanya berlaku bila fiturnya aktif di Pengaturan. */
      const handleShowCommand = (cmd: RemoteCommand) => {
        const { features } = get().show
        switch (cmd.type) {
          case 'toggleBlank':
            if (features.blankFreeze) get().toggleBlank()
            break
          case 'toggleFreeze':
            if (features.blankFreeze) get().toggleFreeze()
            break
          case 'speakerStart':
            if (features.speakerTimer) get().startSpeakerTimer()
            break
          case 'speakerPause':
            if (features.speakerTimer) get().pauseSpeakerTimer()
            break
          case 'speakerReset':
            if (features.speakerTimer) get().resetSpeakerTimer()
            break
          case 'speakerAdjust':
            if (features.speakerTimer) get().adjustSpeakerTimer(cmd.minutes)
            break
          case 'countdownStart':
            if (features.countdown) get().startCountdown(cmd.minutes)
            break
          case 'countdownAdjust':
            if (features.countdown) get().adjustCountdown(cmd.minutes)
            break
          case 'countdownStop':
            if (features.countdown) get().stopCountdown()
            break
          case 'setTickerVisible':
            if (features.ticker) get().setTickerVisible(cmd.visible)
            break
          case 'rundownNext':
            void get().nextRundownItem()
            break
          case 'rundownPrevious':
            void get().previousRundownItem()
            break
        }
      }

      switch (command.type) {
        case 'selectSlot':
          get().selectSlot(command.slotId)
          break
        case 'setSpotlightSlot':
          get().setSpotlightSlot(command.slotId)
          break
        case 'toggleSlot':
          await get().toggleSlot(command.slotId)
          break
        case 'setSlotVolume':
          get().setSlotVolume(command.slotId, command.volume)
          break
        case 'stepPdfPage':
          get().stepPdfPage(command.slotId, command.delta)
          break
        case 'stepSlotZoom':
          get().stepSlotZoom(command.slotId, command.delta)
          break
        case 'rotateSlot':
          get().rotateSlotClockwise(command.slotId)
          break
        case 'toggleSlotFitMode':
          get().toggleSlotFitMode(command.slotId)
          break
        case 'resetSlotView':
          get().resetSlotView(command.slotId)
          break
        case 'setSlotScroll':
          get().setSlotScroll(command.slotId, command.leftRatio, command.topRatio)
          break
        case 'toggleSlotVideo':
          await get().toggleSlotVideo(command.slotId)
          break
        case 'toggleSlotVideoAutoplay':
          get().toggleSlotVideoAutoplay(command.slotId)
          break
        case 'seekSlotVideo':
          get().seekSlotVideo(command.slotId, command.time)
          break
        case 'reportSlotVideoMetrics':
          get().reportSlotVideoMetrics(command.slotId, command.currentTime, command.duration)
          break
        case 'toggleAudio':
          await get().toggleAudioPlayback()
          break
        case 'nextAudio':
          await get().nextAudioTrack()
          break
        case 'previousAudio':
          await get().previousAudioTrack()
          break
        case 'setAudioVolume':
          get().setAudioVolume(command.volume)
          break
        case 'openOutput':
          await get().openOutput()
          break
        case 'closeOutput':
          await get().closeOutput()
          break
        case 'setLayoutMode':
          get().setLayoutMode(command.mode)
          break
        default:
          handleShowCommand(command)
          break
      }
    },
  }
}
