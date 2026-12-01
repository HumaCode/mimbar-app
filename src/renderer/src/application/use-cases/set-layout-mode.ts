import { Stage } from '../../domain/entities/stage'
import type { LayoutMode } from '../../domain/services/layout-calculator'

export function setLayoutMode(stage: Stage, mode: LayoutMode): Stage {
  return stage.setLayoutMode(mode)
}

