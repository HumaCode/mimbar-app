import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'
import type { MediaPlayerPort } from '../ports/media-player.port'

export async function toggleSlotVideo(
  stage: Stage,
  slotId: string,
  mediaPlayer: MediaPlayerPort,
): Promise<Stage> {
  const id = SlotId.create(slotId)
  const nextStage = stage.toggleSlotVideoPaused(id)
  const updated = nextStage.getSlot(id)

  if (updated.media?.type === 'video' && updated.active) {
    if (updated.videoPaused) {
      await mediaPlayer.pause(id.value)
    } else {
      await mediaPlayer.play(id.value)
    }
  }

  return nextStage
}

