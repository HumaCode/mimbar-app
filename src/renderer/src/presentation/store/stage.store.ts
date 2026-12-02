import type { DisplayInfo, RemoteCommand, RemoteServerStatus } from '@shared/ipc-contract'
import { create } from 'zustand'
import { toStageDto, type StageDto } from '../../application/dto/stage.dto'
import { addSlot as addSlotUseCase } from '../../application/use-cases/add-slot'
import { assignMedia as assignMediaUseCase } from '../../application/use-cases/assign-media'
import {
  addAudioTracks as addAudioTracksUseCase,
  assignAudioTrack as assignAudioTrackUseCase,
  nextAudioTrack as nextAudioTrackUseCase,
  pauseAudio as pauseAudioUseCase,
  playAudio as playAudioUseCase,
  previousAudioTrack as previousAudioTrackUseCase,
  removeAudioTrack as removeAudioTrackUseCase,
  selectAudioTrack as selectAudioTrackUseCase,
  setAudioLoop as setAudioLoopUseCase,
  setAudioVolume as setAudioVolumeUseCase,
} from '../../application/use-cases/audio-channel'
import {
  changePdfPage as changePdfPageUseCase,
  stepPdfPage as stepPdfPageUseCase,
} from '../../application/use-cases/change-pdf-page'
import {
  closeOutput as closeOutputUseCase,
  openOutput as openOutputUseCase,
} from '../../application/use-cases/output-window'
import {
  loadPresetWithReport,
  savePreset as savePresetUseCase,
} from '../../application/use-cases/preset'
import { removeSlot as removeSlotUseCase } from '../../application/use-cases/remove-slot'
import { renameSlot as renameSlotUseCase } from '../../application/use-cases/rename-slot'
import { setLayoutMode as setLayoutModeUseCase } from '../../application/use-cases/set-layout-mode'
import { setSlotAudioDevice as setSlotAudioDeviceUseCase } from '../../application/use-cases/set-slot-audio-device'
import { setSlotVolume as setSlotVolumeUseCase } from '../../application/use-cases/set-slot-volume'
import { setSpotlightSlot as setSpotlightSlotUseCase } from '../../application/use-cases/set-spotlight-slot'
import { toggleSlot as toggleSlotUseCase } from '../../application/use-cases/toggle-slot'
import { toggleSlotVideo as toggleSlotVideoUseCase } from '../../application/use-cases/toggle-slot-video'
import {
  resetSlotView as resetSlotViewUseCase,
  rotateSlotClockwise as rotateSlotClockwiseUseCase,
  setSlotFitMode as setSlotFitModeUseCase,
  setSlotZoom as setSlotZoomUseCase,
  stepSlotZoom as stepSlotZoomUseCase,
} from '../../application/use-cases/update-slot-view'
import { createAppContainer, type AppContainer } from '../../composition-root'
import type { Preset } from '../../domain/entities/preset'
import { Stage } from '../../domain/entities/stage'
import type { LayoutMode } from '../../domain/services/layout-calculator'
import { SlotId } from '../../domain/value-objects/slot-id'
import { listAudioOutputDevices } from '../../infrastructure/audio/web-audio-engine'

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
  assignAudioTrack: () => Promise<void>
  addAudioTracks: () => Promise<void>
  selectAudioTrack: (index: number) => Promise<void>
  removeAudioTrack: (index: number) => Promise<void>
  nextAudioTrack: () => Promise<void>
  previousAudioTrack: () => Promise<void>
  toggleAudioPlayback: () => Promise<void>
  setAudioVolume: (volume: number) => void
  setAudioLoop: (loop: boolean) => void
  setChannelAudioDevice: (deviceId?: string) => Promise<void>
  setTargetDisplayId: (displayId: number | null) => void
  refreshDisplays: () => Promise<void>
  handleDisplaysChanged: (displays: DisplayInfo[], autoOpenOnNewExternal?: boolean) => Promise<void>
  refreshDesktopWallpaper: () => Promise<void>
  pickCustomBackground: () => Promise<void>
  resetCustomBackground: () => void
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
}

export function createStageStore(customContainer?: AppContainer) {
  const container = customContainer ?? createAppContainer()
  const initialStage = Stage.create()

  const CUSTOM_BG_STORAGE_KEY = 'mimbar:custom-background-url'
  const readStoredCustomBackground = (): string | null => {
    try {
      return typeof window !== 'undefined'
        ? window.localStorage.getItem(CUSTOM_BG_STORAGE_KEY)
        : null
    } catch {
      return null
    }
  }

  const slotScrollPositions: Record<string, { leftRatio: number; topRatio: number }> = {}

  const buildDto = (
    nextStage: Stage,
    customBg: string | null,
    wallpaperBg: string | null,
  ): StageDto => {
    const base = toStageDto(nextStage, container.layoutCalculator)
    return {
      ...base,
      slots: base.slots.map((slot) => {
        const scroll = slotScrollPositions[slot.id]
        return scroll
          ? {
              ...slot,
              scrollLeftRatio: scroll.leftRatio,
              scrollTopRatio: scroll.topRatio,
            }
          : slot
      }),
      desktopBackgroundUrl: customBg ?? wallpaperBg ?? null,
    }
  }

  const syncExternal = (nextDto: StageDto) => {
    if (typeof window !== 'undefined' && window.mimbarApi) {
      window.mimbarApi.syncOutputState(nextDto)
    }
  }

  let readState: (() => StageStoreState) | null = null

  const commit = (set: (partial: Partial<StageStoreState>) => void, nextStage: Stage): void => {
    const current = readState?.()
    const nextDto = buildDto(
      nextStage,
      current?.customBackgroundUrl ?? readStoredCustomBackground(),
      current?.desktopWallpaperUrl ?? null,
    )
    set({
      stage: nextStage,
      dto: nextDto,
      errorMessage: null,
    })
    syncExternal(nextDto)
  }

  const initialCustomBg = readStoredCustomBackground()

  const store = create<StageStoreState>((set, get) => ({
    container,
    stage: initialStage,
    dto: buildDto(initialStage, initialCustomBg, null),
    presets: [],
    presetsLoading: false,
    missingFilesWarning: [],
    displays: [],
    targetDisplayId: null,
    displaysInitialized: false,
    desktopWallpaperUrl: null,
    customBackgroundUrl: initialCustomBg,
    audioDevices: [],
    channelAudioDeviceId: undefined,
    remoteStatus: {
      running: false,
      port: 4120,
      urls: [],
      connectedClients: 0,
    },
    errorMessage: null,

    clearError: () => set({ errorMessage: null }),
    clearMissingFilesWarning: () => set({ missingFilesWarning: [] }),

    selectSlot: (slotId) => {
      try {
        const nextStage = get().stage.selectSlot(SlotId.create(slotId))
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    setSpotlightSlot: (slotId) => {
      try {
        const nextStage = setSpotlightSlotUseCase(get().stage, slotId)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    setLayoutMode: (mode) => {
      try {
        const nextStage = setLayoutModeUseCase(get().stage, mode)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    addSlot: () => {
      try {
        const nextStage = addSlotUseCase(get().stage)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    removeSlot: async (slotId) => {
      try {
        const exists = get().stage.slots.some((slot) => slot.id.value === slotId)
        if (!exists) return
        const nextStage = await removeSlotUseCase(get().stage, slotId, container.mediaPlayer)
        delete slotScrollPositions[slotId]
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    renameSlot: (slotId, name) => {
      try {
        const nextStage = renameSlotUseCase(get().stage, slotId, name)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    toggleSlot: async (slotId) => {
      try {
        const nextStage = await toggleSlotUseCase(get().stage, slotId, container.mediaPlayer)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    toggleSlotByIndex: async (index) => {
      const target = get().stage.slots[index]
      if (!target) return
      await get().toggleSlot(target.id.value)
    },

    setSlotVolume: (slotId, volume) => {
      try {
        const nextStage = setSlotVolumeUseCase(get().stage, slotId, volume, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    setSlotAudioDevice: async (slotId, deviceId) => {
      try {
        const nextStage = await setSlotAudioDeviceUseCase(
          get().stage,
          slotId,
          deviceId,
          container.audioEngine,
        )
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    stepSelectedSlotVolume: (delta) => {
      const { stage } = get()
      const selected = stage.getSlot(stage.selectedSlotId)
      get().setSlotVolume(selected.id.value, selected.volume.value + delta)
    },

    assignMedia: async (slotId) => {
      try {
        const nextStage = await assignMediaUseCase(get().stage, slotId, {
          filePicker: container.filePicker,
          mediaPlayer: container.mediaPlayer,
        })
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    setSlotPdfTotalPages: (slotId, totalPages) => {
      try {
        const current = get().stage.getSlot(SlotId.create(slotId))
        if (current.media?.totalPages === totalPages) return
        const nextStage = get().stage.updateSlotPdfTotalPages(SlotId.create(slotId), totalPages)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    changePdfPage: (slotId, page) => {
      try {
        const nextStage = changePdfPageUseCase(get().stage, slotId, page)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    stepPdfPage: (slotId, delta) => {
      try {
        const nextStage = stepPdfPageUseCase(get().stage, slotId, delta)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    stepSelectedPdfPage: (delta) => {
      const { stage } = get()
      get().stepPdfPage(stage.selectedSlotId.value, delta)
    },

    setSlotZoom: (slotId, zoom) => {
      try {
        const nextStage = setSlotZoomUseCase(get().stage, slotId, zoom)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    stepSlotZoom: (slotId, delta) => {
      try {
        const nextStage = stepSlotZoomUseCase(get().stage, slotId, delta)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    stepSelectedSlotZoom: (delta) => {
      const { stage } = get()
      get().stepSlotZoom(stage.selectedSlotId.value, delta)
    },

    rotateSlotClockwise: (slotId) => {
      try {
        const nextStage = rotateSlotClockwiseUseCase(get().stage, slotId)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    toggleSlotFitMode: (slotId) => {
      try {
        const current = get().stage.getSlot(SlotId.create(slotId))
        const nextMode = current.fitMode === 'page' ? 'width' : 'page'
        const nextStage = setSlotFitModeUseCase(get().stage, slotId, nextMode)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    resetSlotView: (slotId) => {
      try {
        delete slotScrollPositions[slotId]
        const nextStage = resetSlotViewUseCase(get().stage, slotId)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    resetSelectedSlotView: () => {
      const { stage } = get()
      get().resetSlotView(stage.selectedSlotId.value)
    },

    setSlotScroll: (slotId, leftRatio, topRatio) => {
      const clampedLeft = Math.min(1, Math.max(0, leftRatio))
      const clampedTop = Math.min(1, Math.max(0, topRatio))
      const prev = slotScrollPositions[slotId]
      if (
        prev &&
        Math.abs(prev.leftRatio - clampedLeft) < 0.005 &&
        Math.abs(prev.topRatio - clampedTop) < 0.005
      ) {
        return
      }
      slotScrollPositions[slotId] = { leftRatio: clampedLeft, topRatio: clampedTop }
      const nextDto = buildDto(get().stage, get().customBackgroundUrl, get().desktopWallpaperUrl)
      set({ dto: nextDto })
      syncExternal(nextDto)
    },

    toggleSlotVideo: async (slotId) => {
      try {
        const nextStage = await toggleSlotVideoUseCase(get().stage, slotId, container.mediaPlayer)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    toggleSelectedSlotVideo: async () => {
      const { stage } = get()
      const selected = stage.getSlot(stage.selectedSlotId)
      if (selected.media?.type === 'video') {
        await get().toggleSlotVideo(selected.id.value)
      }
    },

    assignAudioTrack: async () => {
      try {
        const nextStage = await assignAudioTrackUseCase(get().stage, {
          filePicker: container.filePicker,
          audioEngine: container.audioEngine,
        })
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    addAudioTracks: async () => {
      try {
        const nextStage = await addAudioTracksUseCase(get().stage, {
          filePicker: container.filePicker,
          audioEngine: container.audioEngine,
        })
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    selectAudioTrack: async (index) => {
      try {
        const nextStage = await selectAudioTrackUseCase(get().stage, index, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    removeAudioTrack: async (index) => {
      try {
        const nextStage = await removeAudioTrackUseCase(get().stage, index, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    nextAudioTrack: async () => {
      try {
        const nextStage = await nextAudioTrackUseCase(get().stage, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    previousAudioTrack: async () => {
      try {
        const nextStage = await previousAudioTrackUseCase(get().stage, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    toggleAudioPlayback: async () => {
      try {
        const { stage } = get()
        const nextStage = stage.audioChannel.playing
          ? pauseAudioUseCase(stage, container.audioEngine)
          : await playAudioUseCase(stage, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    setAudioVolume: (volume) => {
      try {
        const nextStage = setAudioVolumeUseCase(get().stage, volume, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    setAudioLoop: (loop) => {
      try {
        const nextStage = setAudioLoopUseCase(get().stage, loop, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    setChannelAudioDevice: async (deviceId) => {
      await container.audioEngine.setChannelAudioDevice?.(deviceId)
      set({ channelAudioDeviceId: deviceId || undefined })
    },

    setTargetDisplayId: (displayId) => {
      set({ targetDisplayId: displayId })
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

    refreshDesktopWallpaper: async () => {
      if (typeof window === 'undefined' || !window.mimbarApi) return
      const wallpaperUrl = await window.mimbarApi.getDesktopWallpaper()
      set({ desktopWallpaperUrl: wallpaperUrl })
      commit(set, get().stage)
    },

    pickCustomBackground: async () => {
      if (typeof window === 'undefined') return
      let location: string | null = null
      if (window.mimbarApi) {
        const picked = await window.mimbarApi.pickBackgroundImage()
        location = picked?.location ?? null
      } else {
        location = await pickBrowserBackgroundImage()
      }
      if (!location) return
      try {
        window.localStorage.setItem(CUSTOM_BG_STORAGE_KEY, location)
      } catch {
        // Abaikan jika storage penuh
      }
      set({ customBackgroundUrl: location })
      commit(set, get().stage)
    },

    resetCustomBackground: () => {
      try {
        window.localStorage.removeItem(CUSTOM_BG_STORAGE_KEY)
      } catch {
        // Abaikan
      }
      set({ customBackgroundUrl: null })
      commit(set, get().stage)
    },

    refreshAudioDevices: async () => {
      const devices = await listAudioOutputDevices()
      set({ audioDevices: devices })
    },

    startRemoteServer: async (port) => {
      if (typeof window === 'undefined' || !window.mimbarApi) return
      try {
        const status = await window.mimbarApi.startRemoteServer(port)
        set({ remoteStatus: status })
        syncExternal(get().dto)
      } catch (error) {
        set({ errorMessage: formatError(error) })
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
        set({ errorMessage: formatError(error) })
      }
    },

    closeOutput: async () => {
      try {
        const nextStage = await closeOutputUseCase(get().stage, container.outputWindow)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatError(error) })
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
        set({ presetsLoading: false, errorMessage: formatError(error) })
      }
    },

    saveCurrentPreset: async (name) => {
      try {
        const id = `preset-${Date.now()}`
        await savePresetUseCase(get().stage, { id, name }, container.presetRepository)
        await get().refreshPresets()
      } catch (error) {
        set({ errorMessage: formatError(error) })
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
        set({ errorMessage: formatError(error) })
        return false
      }
    },

    deletePresetById: async (id) => {
      try {
        await container.presetRepository.remove(id)
        await get().refreshPresets()
      } catch (error) {
        set({ errorMessage: formatError(error) })
      }
    },

    handleRemoteCommand: async (command) => {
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
      }
    },
  }))

  readState = store.getState

  container.audioEngine.setOnTrackEnded(() => {
    const { stage } = store.getState()
    const { playlist, currentTrackIndex, loop, playing } = stage.audioChannel
    if (!playing || playlist.length <= 1) return

    const isLast = currentTrackIndex >= playlist.length - 1
    if (isLast && !loop) {
      const paused = pauseAudioUseCase(stage, container.audioEngine)
      commit(store.setState, paused)
      return
    }
    void store.getState().nextAudioTrack()
  })

  return store
}

export const useStageStore = createStageStore()

function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Terjadi kesalahan yang tidak diketahui.'
}

function pickBrowserBackgroundImage(): Promise<string | null> {
  if (typeof document === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.style.display = 'none'

    let settled = false
    const finish = (value: string | null) => {
      if (settled) return
      settled = true
      input.remove()
      resolve(value)
    }

    input.addEventListener('change', () => {
      const file = input.files?.[0]
      if (!file) {
        finish(null)
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        finish(typeof reader.result === 'string' ? reader.result : null)
      }
      reader.onerror = () => finish(null)
      reader.readAsDataURL(file)
    })

    window.addEventListener(
      'focus',
      () => {
        window.setTimeout(() => {
          if (!settled && !input.files?.length) {
            finish(null)
          }
        }, 300)
      },
      { once: true },
    )

    document.body.appendChild(input)
    input.click()
  })
}
