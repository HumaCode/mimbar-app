import { addSlot as addSlotUseCase } from '../../../application/use-cases/add-slot'
import { assignMedia as assignMediaUseCase } from '../../../application/use-cases/assign-media'
import {
  changePdfPage as changePdfPageUseCase,
  stepPdfPage as stepPdfPageUseCase,
} from '../../../application/use-cases/change-pdf-page'
import { removeSlot as removeSlotUseCase } from '../../../application/use-cases/remove-slot'
import { renameSlot as renameSlotUseCase } from '../../../application/use-cases/rename-slot'
import { setLayoutMode as setLayoutModeUseCase } from '../../../application/use-cases/set-layout-mode'
import { setSlotAudioDevice as setSlotAudioDeviceUseCase } from '../../../application/use-cases/set-slot-audio-device'
import { setSlotVolume as setSlotVolumeUseCase } from '../../../application/use-cases/set-slot-volume'
import { setSpotlightSlot as setSpotlightSlotUseCase } from '../../../application/use-cases/set-spotlight-slot'
import { toggleSlot as toggleSlotUseCase } from '../../../application/use-cases/toggle-slot'
import { toggleSlotVideo as toggleSlotVideoUseCase } from '../../../application/use-cases/toggle-slot-video'
import {
  resetSlotView as resetSlotViewUseCase,
  rotateSlotClockwise as rotateSlotClockwiseUseCase,
  setSlotFitMode as setSlotFitModeUseCase,
  setSlotZoom as setSlotZoomUseCase,
  stepSlotZoom as stepSlotZoomUseCase,
} from '../../../application/use-cases/update-slot-view'
import { inferMediaTypeFromFileName, MediaSource } from '../../../domain/value-objects/media-source'
import { SlotId } from '../../../domain/value-objects/slot-id'
import { formatStoreError } from '../stage-store.helpers'
import type { StageStoreState, StoreRuntimeContext } from '../stage-store.types'

type SlotActionKeys =
  | 'selectSlot'
  | 'setSpotlightSlot'
  | 'setLayoutMode'
  | 'addSlot'
  | 'removeSlot'
  | 'renameSlot'
  | 'toggleSlot'
  | 'toggleSlotByIndex'
  | 'setSlotVolume'
  | 'setSlotAudioDevice'
  | 'stepSelectedSlotVolume'
  | 'assignMedia'
  | 'assignDroppedMedia'
  | 'clearSlotMedia'
  | 'assignMediaFromLink'
  | 'downloadSlotYouTubeVideo'
  | 'setSlotPdfTotalPages'
  | 'changePdfPage'
  | 'stepPdfPage'
  | 'stepSelectedPdfPage'
  | 'setSlotZoom'
  | 'stepSlotZoom'
  | 'stepSelectedSlotZoom'
  | 'rotateSlotClockwise'
  | 'toggleSlotFitMode'
  | 'resetSlotView'
  | 'resetSelectedSlotView'
  | 'setSlotScroll'
  | 'toggleSlotVideo'
  | 'toggleSelectedSlotVideo'
  | 'toggleSlotVideoAutoplay'
  | 'seekSlotVideo'
  | 'reportSlotVideoMetrics'

export function createSlotActions(ctx: StoreRuntimeContext): Pick<StageStoreState, SlotActionKeys> {
  const {
    container,
    set,
    get,
    commit,
    buildDto,
    syncExternal,
    slotScrollPositions,
    slotVideoSeeks,
    nextVideoSeekSeq,
  } = ctx

  // Mencegah slotId tak dikenal (mis. dari remote) menumpuk di cache ephemeral.
  const hasSlot = (slotId: string): boolean =>
    get().stage.slots.some((slot) => slot.id.value === slotId)

  return {
    selectSlot: (slotId) => {
      try {
        const nextStage = get().stage.selectSlot(SlotId.create(slotId))
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    setSpotlightSlot: (slotId) => {
      try {
        const nextStage = setSpotlightSlotUseCase(get().stage, slotId)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    setLayoutMode: (mode) => {
      try {
        const nextStage = setLayoutModeUseCase(get().stage, mode)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    addSlot: () => {
      try {
        const nextStage = addSlotUseCase(get().stage)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    removeSlot: async (slotId) => {
      try {
        const exists = get().stage.slots.some((slot) => slot.id.value === slotId)
        if (!exists) return
        const nextStage = await removeSlotUseCase(get().stage, slotId, container.mediaPlayer)
        delete slotScrollPositions[slotId]
        delete slotVideoSeeks[slotId]
        set((state) => {
          const { [slotId]: _removed, ...restMetrics } = state.videoMetrics
          return { videoMetrics: restMetrics }
        })
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    renameSlot: (slotId, name) => {
      try {
        const nextStage = renameSlotUseCase(get().stage, slotId, name)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    toggleSlot: async (slotId) => {
      try {
        const nextStage = await toggleSlotUseCase(get().stage, slotId, container.mediaPlayer)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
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
        set({ errorMessage: formatStoreError(error) })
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
        set({ errorMessage: formatStoreError(error) })
      }
    },

    stepSelectedSlotVolume: (delta) => {
      const { stage } = get()
      const selected = stage.getSlot(stage.selectedSlotId)
      const target =
        stage.outputOpen && !selected.active && stage.activeSlots.length > 0
          ? stage.activeSlots[0]
          : selected
      get().setSlotVolume(target.id.value, target.volume.value + delta)
    },

    assignMedia: async (slotId) => {
      try {
        const nextStage = await assignMediaUseCase(get().stage, slotId, {
          filePicker: container.filePicker,
          mediaPlayer: container.mediaPlayer,
        })
        delete slotVideoSeeks[slotId]
        set((state) => {
          const { [slotId]: _removed, ...restMetrics } = state.videoMetrics
          return { videoMetrics: restMetrics }
        })
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    clearSlotMedia: async (slotId) => {
      try {
        const id = SlotId.create(slotId)
        if (!hasSlot(slotId) || !get().stage.getSlot(id).media) return
        await container.mediaPlayer.dispose(slotId)
        const nextStage = get().stage.clearSlotMedia(id)
        delete slotVideoSeeks[slotId]
        delete slotScrollPositions[slotId]
        set((state) => {
          const { [slotId]: _removed, ...restMetrics } = state.videoMetrics
          return { videoMetrics: restMetrics }
        })
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    assignDroppedMedia: async (slotId, file) => {
      try {
        let media: MediaSource | null = null
        if (typeof window !== 'undefined' && window.mimbarApi) {
          const picked = await window.mimbarApi.authorizeDroppedMedia(file)
          if (picked) {
            media = MediaSource.create({
              type: picked.mediaType,
              fileName: picked.fileName,
              location: picked.location,
            })
          }
        } else if (/\.(pdf|png|jpe?g|webp|gif|bmp|mp4|webm|mov|mkv|m4v)$/i.test(file.name)) {
          media = MediaSource.create({
            type: inferMediaTypeFromFileName(file.name),
            fileName: file.name,
            location: URL.createObjectURL(file),
          })
        }
        if (!media) {
          set({
            errorMessage: `Format "${file.name}" tidak didukung. Gunakan PDF, gambar, atau video.`,
          })
          return false
        }
        const nextStage = await assignMediaUseCase(
          get().stage,
          slotId,
          { filePicker: container.filePicker, mediaPlayer: container.mediaPlayer },
          media,
        )
        delete slotVideoSeeks[slotId]
        set((state) => {
          const { [slotId]: _removed, ...restMetrics } = state.videoMetrics
          return { videoMetrics: restMetrics }
        })
        commit(set, nextStage)
        return true
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
        return false
      }
    },

    assignMediaFromLink: async (slotId, url) => {
      if (typeof window === 'undefined' || !window.mimbarApi) {
        set({ errorMessage: 'Fitur ambil dari link hanya tersedia di aplikasi desktop MIMBAR.' })
        return false
      }
      if (get().slotLinkTasks[slotId]) return false

      set((state) => ({
        slotLinkTasks: {
          ...state.slotLinkTasks,
          [slotId]: { stage: 'preparing', percent: 0 },
        },
        errorMessage: null,
      }))

      const unsubscribe = window.mimbarApi.onMediaLinkProgress((progress) => {
        if (progress.slotId !== slotId) return
        set((state) => ({
          slotLinkTasks: {
            ...state.slotLinkTasks,
            [slotId]: { stage: progress.stage, percent: progress.percent },
          },
        }))
      })

      // Media slot saat unduhan dimulai; dipakai untuk mendeteksi perubahan oleh operator.
      const findSlot = () => get().stage.slots.find((slot) => slot.id.value === slotId)
      const startLocation = findSlot()?.media?.location ?? null

      try {
        const resolved = await window.mimbarApi.resolveMediaLink({ slotId, url })
        const current = findSlot()
        if (!current || (current.media?.location ?? null) !== startLocation) {
          // Slot dihapus atau materinya diganti selama unduhan: jangan timpa pilihan operator.
          return false
        }
        const id = SlotId.create(slotId)
        const media = MediaSource.create({
          type: resolved.mediaType,
          fileName: resolved.fileName,
          location: resolved.location,
        })
        const nextStage = get().stage.assignMedia(id, media)
        await container.mediaPlayer.load(nextStage.getSlot(id))
        delete slotVideoSeeks[slotId]
        set((state) => {
          const { [slotId]: _removed, ...restMetrics } = state.videoMetrics
          return { videoMetrics: restMetrics }
        })
        commit(set, nextStage)
        return true
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
        return false
      } finally {
        unsubscribe()
        set((state) => {
          const { [slotId]: _done, ...rest } = state.slotLinkTasks
          return { slotLinkTasks: rest }
        })
      }
    },

    downloadSlotYouTubeVideo: async (slotId, videoId, title) => {
      if (typeof window === 'undefined' || !window.mimbarApi) return
      if (get().slotLinkTasks[slotId]) return

      set((state) => ({
        slotLinkTasks: {
          ...state.slotLinkTasks,
          [slotId]: { stage: 'preparing', percent: 0 },
        },
        errorMessage: null,
      }))

      const unsubscribe = window.mimbarApi.onMediaLinkProgress((progress) => {
        if (progress.slotId !== slotId) return
        set((state) => ({
          slotLinkTasks: {
            ...state.slotLinkTasks,
            [slotId]: { stage: progress.stage, percent: progress.percent },
          },
        }))
      })

      try {
        const resolved = await window.mimbarApi.downloadYouTubeSlotVideo({
          slotId,
          videoId,
          title,
        })
        const id = SlotId.create(slotId)
        const currentSlot = get().stage.slots.find((slot) => slot.id.value === slotId)
        if (currentSlot?.media?.location !== `youtube:${videoId}`) {
          return
        }
        const media = MediaSource.create({
          type: 'video',
          fileName: resolved.fileName,
          location: resolved.location,
        })
        const nextStage = get().stage.assignMedia(id, media)
        await container.mediaPlayer.load(nextStage.getSlot(id))
        delete slotVideoSeeks[slotId]
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      } finally {
        unsubscribe()
        set((state) => {
          const { [slotId]: _done, ...rest } = state.slotLinkTasks
          return { slotLinkTasks: rest }
        })
      }
    },

    setSlotPdfTotalPages: (slotId, totalPages) => {
      try {
        const current = get().stage.getSlot(SlotId.create(slotId))
        if (current.media?.totalPages === totalPages) return
        const nextStage = get().stage.updateSlotPdfTotalPages(SlotId.create(slotId), totalPages)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    changePdfPage: (slotId, page) => {
      try {
        const nextStage = changePdfPageUseCase(get().stage, slotId, page)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    stepPdfPage: (slotId, delta) => {
      try {
        const nextStage = stepPdfPageUseCase(get().stage, slotId, delta)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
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
        set({ errorMessage: formatStoreError(error) })
      }
    },

    stepSlotZoom: (slotId, delta) => {
      try {
        const nextStage = stepSlotZoomUseCase(get().stage, slotId, delta)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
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
        set({ errorMessage: formatStoreError(error) })
      }
    },

    toggleSlotFitMode: (slotId) => {
      try {
        const current = get().stage.getSlot(SlotId.create(slotId))
        const nextMode = current.fitMode === 'page' ? 'width' : 'page'
        const nextStage = setSlotFitModeUseCase(get().stage, slotId, nextMode)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    resetSlotView: (slotId) => {
      try {
        delete slotScrollPositions[slotId]
        const nextStage = resetSlotViewUseCase(get().stage, slotId)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    resetSelectedSlotView: () => {
      const { stage } = get()
      get().resetSlotView(stage.selectedSlotId.value)
    },

    setSlotScroll: (slotId, leftRatio, topRatio) => {
      if (!hasSlot(slotId) || !Number.isFinite(leftRatio) || !Number.isFinite(topRatio)) return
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
        set({ errorMessage: formatStoreError(error) })
      }
    },

    toggleSelectedSlotVideo: async () => {
      const { stage } = get()
      const selected = stage.getSlot(stage.selectedSlotId)
      if (selected.media?.type === 'video') {
        await get().toggleSlotVideo(selected.id.value)
      }
    },

    toggleSlotVideoAutoplay: (slotId) => {
      try {
        const nextStage = get().stage.toggleSlotVideoAutoplay(SlotId.create(slotId))
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    seekSlotVideo: (slotId, time) => {
      if (!hasSlot(slotId)) return
      const safeTime = Math.max(0, Number.isFinite(time) ? time : 0)
      slotVideoSeeks[slotId] = { time: safeTime, seq: nextVideoSeekSeq() }
      const nextDto = buildDto(get().stage, get().customBackgroundUrl, get().desktopWallpaperUrl)
      set((state) => {
        const prev = state.videoMetrics[slotId]
        return {
          dto: nextDto,
          videoMetrics: {
            ...state.videoMetrics,
            [slotId]: {
              currentTime: safeTime,
              duration: prev?.duration ?? 0,
            },
          },
        }
      })
      syncExternal(nextDto)
    },

    reportSlotVideoMetrics: (slotId, currentTime, duration) => {
      if (!hasSlot(slotId)) return
      const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0
      const safeTime =
        Number.isFinite(currentTime) && currentTime >= 0
          ? safeDuration > 0
            ? Math.min(currentTime, safeDuration)
            : currentTime
          : 0
      set((state) => {
        const prev = state.videoMetrics[slotId]
        if (
          prev &&
          Math.abs(prev.currentTime - safeTime) < 0.2 &&
          Math.abs(prev.duration - safeDuration) < 0.2
        ) {
          return state
        }
        return {
          videoMetrics: {
            ...state.videoMetrics,
            [slotId]: { currentTime: safeTime, duration: safeDuration },
          },
        }
      })
    },
  }
}
