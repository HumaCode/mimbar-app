import type { Preset } from '../../domain/entities/preset'

export interface PresetRepositoryPort {
  list(): Promise<Preset[]>
  save(preset: Preset): Promise<void>
  load(id: string): Promise<Preset | null>
  remove(id: string): Promise<void>
}

