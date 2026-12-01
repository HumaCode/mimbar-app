import type { PresetRepositoryPort } from '../../application/ports/preset-repository.port'
import type { Preset } from '../../domain/entities/preset'

export class MemoryPresetRepository implements PresetRepositoryPort {
  private readonly store = new Map<string, Preset>()

  async list(): Promise<Preset[]> {
    return [...this.store.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  async save(preset: Preset): Promise<void> {
    this.store.set(preset.id, structuredClone(preset))
  }

  async load(id: string): Promise<Preset | null> {
    const found = this.store.get(id)
    return found ? structuredClone(found) : null
  }

  async remove(id: string): Promise<void> {
    this.store.delete(id)
  }
}

