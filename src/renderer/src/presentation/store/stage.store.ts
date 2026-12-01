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
import { setSlotVolume as setSlotVolumeUseCase } from '../../application/use-cases/set-slot-volume'
import { toggleSlot as toggleSlotUseCase } from '../../application/use-cases/toggle-slot'
import { createAppContainer, type AppContainer } from '../../composition-root'
import type { Preset } from '../../domain/entities/preset'
import { Stage } from '../../domain/entities/stage'
import type { LayoutMode } from '../../domain/services/layout-calculator'
import { SlotId } from '../../domain/value-objects/slot-id'

export interface StageStoreState {
  container: AppContainer
  stage: Stage
  dto: StageDto
  presets: Preset[]
  presetsLoading: boolean
  missingFilesWarning: string[]
  errorMessage: string | null
  clearError: () => void
  clearMissingFilesWarning: () => void
  selectSlot: (slotId: string) => void
  setLayoutMode: (mode: LayoutMode) => void
  addSlot: () => void
  removeSlot: (slotId: string) => Promise<void>
  renameSlot: (slotId: string, name: string) => void
  toggleSlot: (slotId: string) => Promise<void>
  toggleSlotByIndex: (index: number) => Promise<void>
  setSlotVolume: (slotId: string, volume: number) => void
  stepSelectedSlotVolume: (delta: number) => void
  assignMedia: (slotId: string) => Promise<void>
  setSlotPdfTotalPages: (slotId: string, totalPages: number) => void
  changePdfPage: (slotId: string, page: number) => void
  stepPdfPage: (slotId: string, delta: -1 | 1) => void
  stepSelectedPdfPage: (delta: -1 | 1) => void
  assignAudioTrack: () => Promise<void>
  addAudioTracks: () => Promise<void>
  selectAudioTrack: (index: number) => Promise<void>
  removeAudioTrack: (index: number) => Promise<void>
  nextAudioTrack: () => Promise<void>
  previousAudioTrack: () => Promise<void>
  toggleAudioPlayback: () => Promise<void>
  setAudioVolume: (volume: number) => void
  setAudioLoop: (loop: boolean) => void
  openOutput: () => Promise<void>
  closeOutput: () => Promise<void>
  toggleOutput: () => Promise<void>
  refreshPresets: () => Promise<void>
  saveCurrentPreset: (name: string) => Promise<void>
  loadPresetById: (id: string) => Promise<boolean>
  deletePresetById: (id: string) => Promise<void>
}

export function createStageStore(customContainer?: AppContainer) {
  const container = customContainer ?? createAppContainer()
  const initialStage = Stage.create()

  const commit = (set: (partial: Partial<StageStoreState>) => void, nextStage: Stage): void => {
    set({
      stage: nextStage,
      dto: toStageDto(nextStage, container.layoutCalculator),
      errorMessage: null,
    })
  }

  const store = create<StageStoreState>((set, get) => ({
    container,
    stage: initialStage,
    dto: toStageDto(initialStage, container.layoutCalculator),
    presets: [],
    presetsLoading: false,
    missingFilesWarning: [],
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
        const nextStage = await removeSlotUseCase(get().stage, slotId, container.mediaPlayer)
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

    openOutput: async () => {
      try {
        const nextStage = await openOutputUseCase(get().stage, container.outputWindow)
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

        set({
          stage: loadedStage,
          dto: toStageDto(loadedStage, container.layoutCalculator),
          missingFilesWarning: missingFiles,
          errorMessage: null,
        })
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
  }))

  // Auto-advance playlist saat lagu selesai diputar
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
