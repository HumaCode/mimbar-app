import type { AudioTrack } from '../../domain/entities/audio-channel'
import { Stage } from '../../domain/entities/stage'
import { Volume } from '../../domain/value-objects/volume'
import type { AudioEnginePort } from '../ports/audio-engine.port'
import type { FilePickerPort } from '../ports/file-picker.port'

export async function assignAudioTrack(
  stage: Stage,
  deps: {
    filePicker: FilePickerPort
    audioEngine: AudioEnginePort
  },
  providedTrack?: AudioTrack,
): Promise<Stage> {
  const track = providedTrack ?? (await deps.filePicker.pickAudio())
  if (!track) {
    return stage
  }
  const nextStage = stage.assignAudioTrack(track)
  await deps.audioEngine.loadTrack?.(track)
  return nextStage
}

export async function addAudioTracks(
  stage: Stage,
  deps: {
    filePicker: FilePickerPort
    audioEngine: AudioEnginePort
  },
  providedTracks?: AudioTrack[],
): Promise<Stage> {
  const tracks =
    providedTracks ??
    (deps.filePicker.pickAudioList
      ? await deps.filePicker.pickAudioList()
      : await pickSingleAsList(deps.filePicker))
  if (tracks.length === 0) {
    return stage
  }

  const hadTrack = Boolean(stage.audioChannel.track)
  const nextStage = stage.addAudioTracks(tracks)
  if (!hadTrack && nextStage.audioChannel.track) {
    await deps.audioEngine.loadTrack?.(nextStage.audioChannel.track)
  }
  return nextStage
}

export async function selectAudioTrack(
  stage: Stage,
  index: number,
  audioEngine: AudioEnginePort,
): Promise<Stage> {
  const nextStage = stage.selectAudioTrack(index)
  const track = nextStage.audioChannel.track
  if (track) {
    await audioEngine.loadTrack?.(track)
    if (nextStage.audioChannel.playing) {
      await audioEngine.playChannel(
        nextStage.audioChannel.playlist.length <= 1 && nextStage.audioChannel.loop,
      )
    }
  }
  return nextStage
}

export async function nextAudioTrack(stage: Stage, audioEngine: AudioEnginePort): Promise<Stage> {
  const nextStage = stage.nextAudioTrack()
  const track = nextStage.audioChannel.track
  if (track) {
    await audioEngine.loadTrack?.(track)
    if (nextStage.audioChannel.playing) {
      await audioEngine.playChannel(
        nextStage.audioChannel.playlist.length <= 1 && nextStage.audioChannel.loop,
      )
    }
  }
  return nextStage
}

export async function previousAudioTrack(
  stage: Stage,
  audioEngine: AudioEnginePort,
): Promise<Stage> {
  const nextStage = stage.previousAudioTrack()
  const track = nextStage.audioChannel.track
  if (track) {
    await audioEngine.loadTrack?.(track)
    if (nextStage.audioChannel.playing) {
      await audioEngine.playChannel(
        nextStage.audioChannel.playlist.length <= 1 && nextStage.audioChannel.loop,
      )
    }
  }
  return nextStage
}

export async function removeAudioTrack(
  stage: Stage,
  index: number,
  audioEngine: AudioEnginePort,
): Promise<Stage> {
  const prevTrack = stage.audioChannel.track
  const nextStage = stage.removeAudioTrack(index)
  const nextTrack = nextStage.audioChannel.track

  if (!nextTrack) {
    if (audioEngine.stopChannel) {
      audioEngine.stopChannel()
    } else {
      audioEngine.pauseChannel()
    }
  } else if (nextTrack.location !== prevTrack?.location) {
    await audioEngine.loadTrack?.(nextTrack)
  }

  return nextStage
}

export async function playAudio(stage: Stage, audioEngine: AudioEnginePort): Promise<Stage> {
  const nextStage = stage.playAudio()
  if (nextStage.audioChannel.playing) {
    const singleTrackLoop =
      nextStage.audioChannel.playlist.length <= 1 && nextStage.audioChannel.loop
    await audioEngine.playChannel(singleTrackLoop)
  }
  return nextStage
}

export function pauseAudio(stage: Stage, audioEngine: AudioEnginePort): Stage {
  const nextStage = stage.pauseAudio()
  audioEngine.pauseChannel()
  return nextStage
}

export function setAudioVolume(
  stage: Stage,
  rawVolume: number,
  audioEngine: AudioEnginePort,
): Stage {
  const volume = Volume.create(rawVolume)
  const nextStage = stage.setAudioVolume(volume)
  audioEngine.setChannelVolume(volume.value)
  return nextStage
}

export function setAudioLoop(stage: Stage, loop: boolean, audioEngine: AudioEnginePort): Stage {
  const nextStage = stage.setAudioLoop(loop)
  const singleTrackLoop = nextStage.audioChannel.playlist.length <= 1 && loop
  audioEngine.setChannelLoop?.(singleTrackLoop)
  return nextStage
}

async function pickSingleAsList(filePicker: FilePickerPort): Promise<AudioTrack[]> {
  const single = await filePicker.pickAudio()
  return single ? [single] : []
}
