import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'
import type { MediaPlayerPort } from '../ports/media-player.port'

export async function toggleSlot(
  stage: Stage,
  slotId: string,
  mediaPlayer: MediaPlayerPort,
): Promise<Stage> {
  const id = SlotId.create(slotId)
  const nextStage = stage.toggleSlot(id)
  const updatedSlot = nextStage.getSlot(id)

  if (updatedSlot.media) {
    if (updatedSlot.active) {
      await mediaPlayer.play(id.value)
    } else {
      await mediaPlayer.pause(id.value)
    }
  }

  return nextStage
}

