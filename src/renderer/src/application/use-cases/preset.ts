import { AudioChannel } from '../../domain/entities/audio-channel'
import type { Preset } from '../../domain/entities/preset'
import { Slot } from '../../domain/entities/slot'
import { Stage } from '../../domain/entities/stage'
import { MediaSource } from '../../domain/value-objects/media-source'
import { SlotId } from '../../domain/value-objects/slot-id'
import { Volume } from '../../domain/value-objects/volume'
import type { PresetRepositoryPort } from '../ports/preset-repository.port'

export async function savePreset(
  stage: Stage,
  presetMeta: { id: string; name: string },
  repository: PresetRepositoryPort,
): Promise<Preset> {
  const preset: Preset = {
    id: presetMeta.id,
    name: presetMeta.name.trim() || 'Preset tanpa nama',
    updatedAt: new Date().toISOString(),
    slots: stage.slots.map((slot) => ({
      id: slot.id.value,
      name: slot.name,
      active: slot.active,
      volume: slot.volume.value,
      page: slot.page,
      media: slot.media
        ? {
            type: slot.media.type,
            fileName: slot.media.fileName,
            location: slot.media.location,
            totalPages: slot.media.totalPages,
          }
        : undefined,
    })),
    audioChannel: {
      track: stage.audioChannel.track ? { ...stage.audioChannel.track } : undefined,
      volume: stage.audioChannel.volume.value,
      loop: stage.audioChannel.loop,
    },
  }

  await repository.save(preset)
  return preset
}

export async function loadPreset(
  presetId: string,
  repository: PresetRepositoryPort,
): Promise<Stage | null> {
  const preset = await repository.load(presetId)
  if (!preset) {
    return null
  }

  const slots = preset.slots.map((snapshot) =>
    Slot.create({
      id: SlotId.create(snapshot.id),
      name: snapshot.name,
      active: snapshot.active,
      volume: Volume.create(snapshot.volume),
      page: snapshot.page,
      media: snapshot.media ? MediaSource.create(snapshot.media) : undefined,
    }),
  )

  const audioChannel = AudioChannel.create({
    track: preset.audioChannel.track,
    volume: Volume.create(preset.audioChannel.volume),
    loop: preset.audioChannel.loop,
    playing: false,
  })

  return Stage.create({
    slots,
    audioChannel,
    outputOpen: false,
  })
}

