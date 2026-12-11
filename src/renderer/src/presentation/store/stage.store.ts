import { create } from 'zustand'
import { pauseAudio as pauseAudioUseCase } from '../../application/use-cases/audio-channel'
import { createAppContainer, type AppContainer } from '../../composition-root'
import { Stage } from '../../domain/entities/stage'
import { deriveOverlay, deriveShowStatus, loadShowState } from './show-state'
import { createAudioActions } from './slices/audio-actions'
import { createShowActions } from './slices/show-actions'
import { createRundownActions } from './slices/rundown-actions'
import { deriveRundownStatus, loadRundown } from './rundown-state'
import { createSlotActions } from './slices/slot-actions'
import { createSystemActions } from './slices/system-actions'
import {
  buildStageDtoWithEphemeral,
  readStoredCustomBackground,
  syncExternalOutput,
} from './stage-store.helpers'
import type {
  AudioDeviceOption,
  StageStoreState,
  StoreRuntimeContext,
  StoreSet,
} from './stage-store.types'

export type { AudioDeviceOption, StageStoreState }

export function createStageStore(customContainer?: AppContainer) {
  const container = customContainer ?? createAppContainer()
  const initialStage = Stage.create()
  const slotScrollPositions: Record<string, { leftRatio: number; topRatio: number }> = {}
  const slotVideoSeeks: Record<string, { time: number; seq: number }> = {}
  let videoSeekSeq = 0
  let readState: (() => StageStoreState) | null = null
  const initialShow = loadShowState()
  const initialRundown = loadRundown()

  const buildDto = (nextStage: Stage, customBg: string | null, wallpaperBg: string | null) =>
    buildStageDtoWithEphemeral({
      stage: nextStage,
      layoutCalculator: container.layoutCalculator,
      customBg,
      wallpaperBg,
      slotScrollPositions,
      slotVideoSeeks,
      overlay: deriveOverlay(readState?.().show ?? initialShow),
      showStatus: deriveShowStatus(readState?.().show ?? initialShow),
      rundown: deriveRundownStatus(readState?.().rundown ?? initialRundown),
    })

  const commit = (setFn: StoreSet, nextStage: Stage): void => {
    const current = readState?.()
    const nextDto = buildDto(
      nextStage,
      current?.customBackgroundUrl ?? readStoredCustomBackground(),
      current?.desktopWallpaperUrl ?? null,
    )
    setFn({
      stage: nextStage,
      dto: nextDto,
      errorMessage: null,
    })
    syncExternalOutput(nextDto)
  }

  const initialCustomBg = readStoredCustomBackground()

  const store = create<StageStoreState>((set, get) => {
    const ctx: StoreRuntimeContext = {
      container,
      set,
      get,
      commit,
      buildDto,
      syncExternal: syncExternalOutput,
      slotScrollPositions,
      slotVideoSeeks,
      nextVideoSeekSeq: () => ++videoSeekSeq,
    }

    return {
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
      videoMetrics: {},
      channelAudioMetrics: { currentTime: 0, duration: 0 },
      youtubeAdding: false,
      youtubeDownloads: {},
      slotLinkTasks: {},
      errorMessage: null,
      show: initialShow,
      rundown: initialRundown,

      clearError: () => set({ errorMessage: null }),
      clearMissingFilesWarning: () => set({ missingFilesWarning: [] }),

      ...createSlotActions(ctx),
      ...createAudioActions(ctx),
      ...createSystemActions(ctx),
      ...createShowActions(ctx),
      ...createRundownActions(ctx),
    }
  })

  readState = store.getState

  container.audioEngine.setOnChannelProgress?.((currentTime, duration) => {
    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0
    const safeTime =
      Number.isFinite(currentTime) && currentTime >= 0
        ? safeDuration > 0
          ? Math.min(currentTime, safeDuration)
          : currentTime
        : 0
    store.setState((state) => {
      const prev = state.channelAudioMetrics
      if (
        Math.abs(prev.currentTime - safeTime) < 0.2 &&
        Math.abs(prev.duration - safeDuration) < 0.2
      ) {
        return state
      }
      return {
        channelAudioMetrics: { currentTime: safeTime, duration: safeDuration },
      }
    })
  })

  container.audioEngine.setOnChannelError?.((message) => {
    const { stage } = store.getState()
    if (stage.audioChannel.playing) {
      const paused = pauseAudioUseCase(stage, container.audioEngine)
      commit(store.setState, paused)
    }
    store.setState({ errorMessage: message })
  })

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
