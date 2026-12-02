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

  for (const prevSlot of stage.slots) {
    const nextSlot = nextStage.getSlot(prevSlot.id)
    if (!nextSlot.media || prevSlot.active === nextSlot.active) continue

    if (nextSlot.active && !nextSlot.videoPaused) {
      await mediaPlayer.play(nextSlot.id.value)
    } else {
      await mediaPlayer.pause(nextSlot.id.value)
    }
  }

  return nextStage
}
