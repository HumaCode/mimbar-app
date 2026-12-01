import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'
import { Volume } from '../../domain/value-objects/volume'
import type { AudioEnginePort } from '../ports/audio-engine.port'

export function setSlotVolume(
  stage: Stage,
  slotId: string,
  rawVolume: number,
  audioEngine: AudioEnginePort,
): Stage {
  const id = SlotId.create(slotId)
  const volume = Volume.create(rawVolume)
  const nextStage = stage.setSlotVolume(id, volume)
  audioEngine.setSlotVolume(id.value, volume.value)
  return nextStage
}

