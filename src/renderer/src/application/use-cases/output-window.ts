import { Stage } from '../../domain/entities/stage'
import type { OutputWindowPort } from '../ports/output-window.port'

export async function openOutput(
  stage: Stage,
  outputWindow: OutputWindowPort,
  displayId?: number | null,
): Promise<Stage> {
  await outputWindow.open(displayId)
  return stage.openOutput()
}

export async function closeOutput(stage: Stage, outputWindow: OutputWindowPort): Promise<Stage> {
  await outputWindow.close()
  return stage.closeOutput()
}
