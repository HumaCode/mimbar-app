import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'
import type { MediaPlayerPort } from '../ports/media-player.port'

export async function removeSlot(
  stage: Stage,
  slotId: string,
  mediaPlayer: MediaPlayerPort,
): Promise<Stage> {
  const id = SlotId.create(slotId)
  const nextStage = stage.removeSlot(id)
  await mediaPlayer.dispose(id.value)
  return nextStage
}

