import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'

export function changePdfPage(stage: Stage, slotId: string, targetPage: number): Stage {
  return stage.setSlotPdfPage(SlotId.create(slotId), targetPage)
}

export function stepPdfPage(stage: Stage, slotId: string, delta: -1 | 1): Stage {
  const id = SlotId.create(slotId)
  const slot = stage.getSlot(id)
  if (slot.media?.type !== 'pdf') {
    return stage
  }

  const nextPage = slot.page + delta
  if (nextPage < 1) {
    return stage
  }
  if (slot.media.totalPages !== undefined && nextPage > slot.media.totalPages) {
    return stage
  }

  return stage.setSlotPdfPage(id, nextPage)
}

