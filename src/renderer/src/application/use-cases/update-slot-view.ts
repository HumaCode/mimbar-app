import type { SlotFitMode } from '../../domain/entities/slot'
import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'

export function setSlotZoom(stage: Stage, slotId: string, zoom: number): Stage {
  return stage.setSlotZoom(SlotId.create(slotId), zoom)
}

export function stepSlotZoom(stage: Stage, slotId: string, delta: number): Stage {
  const id = SlotId.create(slotId)
  const slot = stage.getSlot(id)
  return stage.setSlotZoom(id, slot.zoom + delta)
}

export function rotateSlotClockwise(stage: Stage, slotId: string): Stage {
  return stage.rotateSlotClockwise(SlotId.create(slotId))
}

export function setSlotFitMode(stage: Stage, slotId: string, fitMode: SlotFitMode): Stage {
  return stage.setSlotFitMode(SlotId.create(slotId), fitMode)
}

export function resetSlotView(stage: Stage, slotId: string): Stage {
  return stage.resetSlotView(SlotId.create(slotId))
}

