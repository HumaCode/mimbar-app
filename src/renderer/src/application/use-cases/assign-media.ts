import { Stage } from '../../domain/entities/stage'
import { MediaSource } from '../../domain/value-objects/media-source'
import { SlotId } from '../../domain/value-objects/slot-id'
import type { FilePickerPort } from '../ports/file-picker.port'
import type { MediaPlayerPort } from '../ports/media-player.port'

export async function assignMedia(
  stage: Stage,
  slotId: string,
  deps: {
    filePicker: FilePickerPort
    mediaPlayer: MediaPlayerPort
  },
  providedSource?: MediaSource,
): Promise<Stage> {
  const id = SlotId.create(slotId)
  stage.getSlot(id)

  const media = providedSource ?? (await deps.filePicker.pickMedia())
  if (!media) {
    return stage
  }

  const nextStage = stage.assignMedia(id, media)
  const updatedSlot = nextStage.getSlot(id)
  await deps.mediaPlayer.load(updatedSlot)
  if (updatedSlot.active) {
    await deps.mediaPlayer.play(id.value)
  }
  return nextStage
}

