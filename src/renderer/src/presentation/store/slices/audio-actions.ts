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
} from '../../../application/use-cases/audio-channel'
import { formatStoreError } from '../stage-store.helpers'
import type { StageStoreState, StoreRuntimeContext } from '../stage-store.types'

type AudioActionKeys =
  | 'assignAudioTrack'
  | 'addAudioTracks'
  | 'addDroppedAudioTracks'
  | 'addYouTubeAudioTrack'
  | 'downloadYouTubeTrack'
  | 'selectAudioTrack'
  | 'removeAudioTrack'
  | 'nextAudioTrack'
  | 'previousAudioTrack'
  | 'toggleAudioPlayback'
  | 'setAudioVolume'
  | 'setAudioLoop'
  | 'seekAudioChannel'
  | 'setChannelAudioDevice'

export function createAudioActions(
  ctx: StoreRuntimeContext,
): Pick<StageStoreState, AudioActionKeys> {
  const { container, set, get, commit } = ctx

  return {
    assignAudioTrack: async () => {
      try {
        const nextStage = await assignAudioTrackUseCase(get().stage, {
          filePicker: container.filePicker,
          audioEngine: container.audioEngine,
        })
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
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
        set({ errorMessage: formatStoreError(error) })
      }
    },

    addDroppedAudioTracks: async (files) => {
      try {
        const tracks: Array<{ fileName: string; location: string }> = []
        for (const file of files) {
          if (typeof window !== 'undefined' && window.mimbarApi) {
            const picked = await window.mimbarApi.authorizeDroppedAudio(file)
            if (picked) tracks.push(picked)
          } else if (/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name)) {
            tracks.push({ fileName: file.name, location: URL.createObjectURL(file) })
          }
        }
        const skipped = files.length - tracks.length
        if (tracks.length > 0) {
          const nextStage = await addAudioTracksUseCase(
            get().stage,
            { filePicker: container.filePicker, audioEngine: container.audioEngine },
            tracks,
          )
          commit(set, nextStage)
        }
        if (skipped > 0) {
          set({
            errorMessage:
              tracks.length > 0
                ? `${skipped} file dilewati karena bukan audio (MP3, WAV, OGG, M4A, AAC, FLAC).`
                : 'File tersebut bukan audio. Gunakan MP3, WAV, OGG, M4A, AAC, atau FLAC.',
          })
        }
        return tracks.length
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
        return 0
      }
    },

    addYouTubeAudioTrack: async (url, autoPlay = true) => {
      if (typeof window === 'undefined' || !window.mimbarApi) {
        set({ errorMessage: 'Fitur musik YouTube hanya tersedia di aplikasi desktop MIMBAR.' })
        return false
      }
      set({ youtubeAdding: true, errorMessage: null })
      try {
        const info = await window.mimbarApi.getYouTubeInfo(url)
        const track = {
          fileName: info.title,
          location: `youtube:${info.videoId}`,
        }
        const currentStage = get().stage
        const withTrack = currentStage.addAudioTracks([track])
        const targetIndex = withTrack.audioChannel.playlist.length - 1
        let nextStage = await selectAudioTrackUseCase(withTrack, targetIndex, container.audioEngine)
        if (autoPlay) {
          nextStage = await playAudioUseCase(nextStage, container.audioEngine)
        }
        commit(set, nextStage)
        set({ youtubeAdding: false })
        return true
      } catch (error) {
        set({ youtubeAdding: false, errorMessage: formatStoreError(error) })
        return false
      }
    },

    downloadYouTubeTrack: async (videoId, title) => {
      if (typeof window === 'undefined' || !window.mimbarApi) return
      if (get().youtubeDownloads[videoId]) return

      set((state) => ({
        youtubeDownloads: {
          ...state.youtubeDownloads,
          [videoId]: { stage: 'preparing', percent: 0 },
        },
        errorMessage: null,
      }))

      const unsubscribe = window.mimbarApi.onYouTubeDownloadProgress((progress) => {
        if (progress.videoId !== videoId) return
        set((state) => ({
          youtubeDownloads: {
            ...state.youtubeDownloads,
            [videoId]: { stage: progress.stage, percent: progress.percent },
          },
        }))
      })

      try {
        const result = await window.mimbarApi.downloadYouTubeAudio({ videoId, title })
        const oldLocation = `youtube:${videoId}`
        const currentStage = get().stage
        const isCurrentlyActive = currentStage.audioChannel.track?.location === oldLocation
        const nextStage = currentStage.replaceAudioTrackLocation(oldLocation, {
          fileName: result.fileName,
          location: result.location,
        })

        // Jika lagu ini sedang diputar lewat streaming, biarkan tetap lanjut agar tidak putus/lag;
        // jika sedang dijeda, langsung muat file offline-nya.
        if (isCurrentlyActive && !nextStage.audioChannel.playing) {
          await container.audioEngine.loadTrack?.({
            fileName: result.fileName,
            location: result.location,
          })
        }

        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      } finally {
        unsubscribe()
        set((state) => {
          const { [videoId]: _done, ...rest } = state.youtubeDownloads
          return { youtubeDownloads: rest }
        })
      }
    },

    selectAudioTrack: async (index) => {
      try {
        const nextStage = await selectAudioTrackUseCase(get().stage, index, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    removeAudioTrack: async (index) => {
      try {
        const nextStage = await removeAudioTrackUseCase(get().stage, index, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    nextAudioTrack: async () => {
      try {
        const nextStage = await nextAudioTrackUseCase(get().stage, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    previousAudioTrack: async () => {
      try {
        const nextStage = await previousAudioTrackUseCase(get().stage, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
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
        set({ errorMessage: formatStoreError(error) })
      }
    },

    setAudioVolume: (volume) => {
      try {
        const nextStage = setAudioVolumeUseCase(get().stage, volume, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    setAudioLoop: (loop) => {
      try {
        const nextStage = setAudioLoopUseCase(get().stage, loop, container.audioEngine)
        commit(set, nextStage)
      } catch (error) {
        set({ errorMessage: formatStoreError(error) })
      }
    },

    seekAudioChannel: (time) => {
      const safeTime = Math.max(0, Number.isFinite(time) ? time : 0)
      container.audioEngine.seekChannel?.(safeTime)
      set((state) => ({
        channelAudioMetrics: {
          currentTime: safeTime,
          duration: state.channelAudioMetrics.duration,
        },
      }))
    },

    setChannelAudioDevice: async (deviceId) => {
      await container.audioEngine.setChannelAudioDevice?.(deviceId)
      set({ channelAudioDeviceId: deviceId || undefined })
    },
  }
}
