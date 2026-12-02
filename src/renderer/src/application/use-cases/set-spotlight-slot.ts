import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'

export function setSpotlightSlot(stage: Stage, slotId: string): Stage {
  return stage.setSpotlightSlot(SlotId.create(slotId))
}
