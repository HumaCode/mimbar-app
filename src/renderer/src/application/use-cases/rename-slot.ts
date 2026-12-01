import { Stage } from '../../domain/entities/stage'
import { SlotId } from '../../domain/value-objects/slot-id'

export function renameSlot(stage: Stage, slotId: string, newName: string): Stage {
  return stage.renameSlot(SlotId.create(slotId), newName)
}

