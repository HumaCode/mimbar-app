import { describe, expect, it } from 'vitest'
import { toStageDto } from '@/application/dto/stage.dto'
import type { AudioEnginePort } from '@/application/ports/audio-engine.port'
import type { FilePickerPort } from '@/application/ports/file-picker.port'
import type { MediaPlayerPort } from '@/application/ports/media-player.port'
import { addSlot } from '@/application/use-cases/add-slot'
import { assignMedia } from '@/application/use-cases/assign-media'
import { changePdfPage, stepPdfPage } from '@/application/use-cases/change-pdf-page'
import { removeSlot } from '@/application/use-cases/remove-slot'
import { renameSlot } from '@/application/use-cases/rename-slot'
import { setSlotAudioDevice } from '@/application/use-cases/set-slot-audio-device'
import { setSlotVolume } from '@/application/use-cases/set-slot-volume'
import { toggleSlot } from '@/application/use-cases/toggle-slot'
import { Stage } from '@/domain/entities/stage'
import { ColumnsLayoutCalculator } from '@/domain/services/layout-calculator'
import { MediaSource } from '@/domain/value-objects/media-source'

function createFakePorts() {
  const calls: string[] = []

  const mediaPlayer: MediaPlayerPort = {
    load: (slot) => {
      calls.push(`media:load:${slot.id.value}`)
    },
    play: (slotId) => {
      calls.push(`media:play:${slotId}`)
    },
    pause: (slotId) => {
      calls.push(`media:pause:${slotId}`)
    },
    dispose: (slotId) => {
      calls.push(`media:dispose:${slotId}`)
    },
  }

  const audioEngine: AudioEnginePort = {
    setSlotVolume: (slotId, volume) => {
      calls.push(`audio:slotVolume:${slotId}:${volume}`)
    },
    setChannelVolume: (volume) => {
      calls.push(`audio:channelVolume:${volume}`)
    },
    playChannel: () => {
      calls.push('audio:playChannel')
    },
    pauseChannel: () => {
      calls.push('audio:pauseChannel')
    },
  }

  const filePicker: FilePickerPort = {
    pickMedia: async () => MediaSource.fromFilePath('C:/acara/slide-utama.pdf', 10),
    pickAudio: async () => ({
      fileName: 'indonesia-raya.mp3',
      location: 'C:/audio/indonesia-raya.mp3',
    }),
  }

  return { calls, mediaPlayer, audioEngine, filePicker }
}

describe('Use Case Stage & Slot', () => {
  it('menambah, mengganti nama, memasang media PDF, memindah halaman, dan toggle slot', async () => {
    const { calls, mediaPlayer, audioEngine, filePicker } = createFakePorts()

    let stage = Stage.create({ layoutMode: 'columns' })
    stage = addSlot(stage)
    stage = renameSlot(stage, 'slot-2', 'Pemateri 2')
    stage = await assignMedia(stage, 'slot-2', { filePicker, mediaPlayer })

    expect(stage.slots[1].name).toBe('Pemateri 2')
    expect(stage.slots[1].media?.type).toBe('pdf')
    expect(stage.slots[1].page).toBe(1)

    stage = stepPdfPage(stage, 'slot-2', 1)
    expect(stage.slots[1].page).toBe(2)

    stage = changePdfPage(stage, 'slot-2', 5)
    expect(stage.slots[1].page).toBe(5)

    // Batas halaman awal dan akhir aman untuk stepPdfPage
    stage = changePdfPage(stage, 'slot-2', 1)
    expect(stepPdfPage(stage, 'slot-2', -1).slots[1].page).toBe(1)

    stage = await toggleSlot(stage, 'slot-2', mediaPlayer)
    expect(stage.slots[1].active).toBe(true)

    stage = await toggleSlot(stage, 'slot-2', mediaPlayer)
    expect(stage.slots[1].active).toBe(false)

    stage = setSlotVolume(stage, 'slot-2', 120, audioEngine)
    expect(stage.slots[1].volume.value).toBe(100)

    stage = await removeSlot(stage, 'slot-2', mediaPlayer)
    expect(stage.slots).toHaveLength(1)

    expect(calls).toEqual([
      'media:load:slot-2',
      'media:play:slot-2',
      'media:pause:slot-2',
      'audio:slotVolume:slot-2:100',
      'media:dispose:slot-2',
    ])
  })

  it('menghasilkan StageDto dengan layout yang sesuai slot aktif', async () => {
    const { mediaPlayer, filePicker } = createFakePorts()
    let stage = Stage.create({ layoutMode: 'columns' })
    stage = addSlot(stage)
    stage = await assignMedia(stage, 'slot-1', { filePicker, mediaPlayer })
    stage = await toggleSlot(stage, 'slot-1', mediaPlayer)

    const dto = toStageDto(stage, new ColumnsLayoutCalculator())
    expect(dto.layout.mode).toBe('columns')
    expect(dto.layout.columns).toBe(1)
    expect(dto.layout.cells[0].slotId).toBe('slot-1')
  })

  it('hanya mengaktifkan satu slot pada mode Layar Tunggal dan menjeda slot sebelumnya', async () => {
    const { calls, mediaPlayer, filePicker } = createFakePorts()
    let stage = Stage.create()
    expect(stage.layoutMode).toBe('single')
    expect(stage.slots[0].active).toBe(true)

    stage = await assignMedia(stage, 'slot-1', { filePicker, mediaPlayer })
    stage = addSlot(stage)
    stage = await assignMedia(stage, 'slot-2', { filePicker, mediaPlayer })

    stage = await toggleSlot(stage, 'slot-2', mediaPlayer)
    expect(stage.slots[0].active).toBe(false)
    expect(stage.slots[1].active).toBe(true)
    expect(calls).toContain('media:pause:slot-1')
    expect(calls).toContain('media:play:slot-2')
  })

  it('mengatur perangkat keluaran audio per slot', async () => {
    const devices: Array<{ slotId: string; deviceId?: string }> = []
    const audioEngine: AudioEnginePort = {
      setSlotVolume: () => {},
      setSlotAudioDevice: (slotId, deviceId) => {
        devices.push({ slotId, deviceId })
      },
      setChannelVolume: () => {},
      playChannel: () => {},
      pauseChannel: () => {},
    }

    let stage = Stage.create({ layoutMode: 'columns' })
    stage = await setSlotAudioDevice(stage, 'slot-1', 'hdmi-audio-1', audioEngine)

    expect(stage.slots[0].audioDeviceId).toBe('hdmi-audio-1')
    expect(devices).toEqual([{ slotId: 'slot-1', deviceId: 'hdmi-audio-1' }])
  })
})
