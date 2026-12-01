import { Stage } from '../../domain/entities/stage'
import type { OutputWindowPort } from '../ports/output-window.port'

export async function openOutput(stage: Stage, outputWindow: OutputWindowPort): Promise<Stage> {
  await outputWindow.open()
  return stage.openOutput()
}

export async function closeOutput(stage: Stage, outputWindow: OutputWindowPort): Promise<Stage> {
  await outputWindow.close()
  return stage.closeOutput()
}

