import { create } from 'zustand'
import { toStageDto, type StageDto } from '../../application/dto/stage.dto'
import { addSlot as addSlotUseCase } from '../../application/use-cases/add-slot'
import { assignMedia as assignMediaUseCase } from '../../application/use-cases/assign-media'
import {
  assignAudioTrack as assignAudioTrackUseCase,
  pauseAudio as pauseAudioUseCase,
  playAudio as playAudioUseCase,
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
import { removeSlot as removeSlotUseCase } from '../../application/use-cases/remove-slot'
import { renameSlot as renameSlotUseCase } from '../../application/use-cases/rename-slot'
import { setSlotVolume as setSlotVolumeUseCase } from '../../application/use-cases/set-slot-volume'
import { toggleSlot as toggleSlotUseCase } from '../../application/use-cases/toggle-slot'
import { createAppContainer, type AppContainer } from '../../composition-root'
import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'

export interface StageStoreState {
  container: AppContainer
  stage: Stage
  dto: StageDto
  errorMessage: string | null
  clearError: () => void
  selectSlot: (slotId: string) => void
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
  toggleAudioPlayback: () => Promise<void>
  setAudioVolume: (volume: number) => void
  setAudioLoop: (loop: boolean) => void
  openOutput: () => Promise<void>
  closeOutput: () => Promise<void>
  toggleOutput: () => Promise<void>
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

  return create<StageStoreState>((set, get) => ({
    container,
    stage: initialStage,
    dto: toStageDto(initialStage, container.layoutCalculator),
    errorMessage: null,

    clearError: () => set({ errorMessage: null }),

    selectSlot: (slotId) => {
      try {
        const nextStage = get().stage.selectSlot(SlotId.create(slotId))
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
  }))
}

export const useStageStore = createStageStore()

function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Terjadi kesalahan yang tidak diketahui.'
}
