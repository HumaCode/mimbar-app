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

export async function playAudio(stage: Stage, audioEngine: AudioEnginePort): Promise<Stage> {
  const nextStage = stage.playAudio()
  if (nextStage.audioChannel.playing) {
    await audioEngine.playChannel(nextStage.audioChannel.loop)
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
  audioEngine.setChannelLoop?.(loop)
  return nextStage
}

