import type { PresetRepositoryPort } from '../../application/ports/preset-repository.port'
import type { Preset } from '../../domain/entities/preset'

export class ElectronPresetRepository implements PresetRepositoryPort {
  async list(): Promise<Preset[]> {
    if (!window.mimbarApi) return []
    return (await window.mimbarApi.listPresets()) as Preset[]
  }

  async save(preset: Preset): Promise<void> {
    if (!window.mimbarApi) return
    await window.mimbarApi.savePreset(preset)
  }

  async load(id: string): Promise<Preset | null> {
    if (!window.mimbarApi) return null
    return (await window.mimbarApi.loadPreset(id)) as Preset | null
  }

  async remove(id: string): Promise<void> {
    if (!window.mimbarApi) return
    await window.mimbarApi.removePreset(id)
  }
}

