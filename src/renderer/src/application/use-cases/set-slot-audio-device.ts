import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'
import type { AudioEnginePort } from '../ports/audio-engine.port'

export async function setSlotAudioDevice(
  stage: Stage,
  slotId: string,
  deviceId: string | undefined,
  audioEngine: AudioEnginePort,
): Promise<Stage> {
  const id = SlotId.create(slotId)
  const nextStage = stage.setSlotAudioDevice(id, deviceId)
  await audioEngine.setSlotAudioDevice?.(id.value, deviceId)
  return nextStage
}

