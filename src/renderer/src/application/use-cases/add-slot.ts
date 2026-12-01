import { Stage } from '../../domain/entities/stage'

export function addSlot(stage: Stage): Stage {
  return stage.addSlot()
}

