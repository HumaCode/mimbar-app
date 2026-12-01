import { describe, expect, it } from 'vitest'
import type { AudioEnginePort } from '@/application/ports/audio-engine.port'
import type { FilePickerPort } from '@/application/ports/file-picker.port'
import type { OutputWindowPort } from '@/application/ports/output-window.port'
import type { PresetRepositoryPort } from '@/application/ports/preset-repository.port'
import {
  addAudioTracks,
  assignAudioTrack,
  nextAudioTrack,
  pauseAudio,
  playAudio,
  setAudioLoop,
  setAudioVolume,
} from '@/application/use-cases/audio-channel'
import { closeOutput, openOutput } from '@/application/use-cases/output-window'
import { loadPreset, loadPresetWithReport, savePreset } from '@/application/use-cases/preset'
import { setLayoutMode } from '@/application/use-cases/set-layout-mode'
import type { Preset } from '@/domain/entities/preset'
import { Stage } from '@/domain/entities/stage'

describe('Use Case AudioChannel, OutputWindow, dan Preset', () => {
  it('mengatur musik latar secara mandiri dan mengendalikan jendela output', async () => {
    const events: string[] = []

    const audioEngine: AudioEnginePort = {
      loadTrack: (track) => {
        events.push(`load:${track.fileName}`)
      },
      setSlotVolume: () => {},
      setChannelVolume: (volume) => {
        events.push(`volume:${volume}`)
      },
      playChannel: (loop) => {
        events.push(`play:${loop}`)
      },
      pauseChannel: () => {
        events.push('pause')
      },
      setChannelLoop: (loop) => {
        events.push(`loop:${loop}`)
      },
    }

    const filePicker: FilePickerPort = {
      pickMedia: async () => null,
      pickAudio: async () => ({
        fileName: 'bagimu-negeri.mp3',
        location: 'C:/audio/bagimu-negeri.mp3',
      }),
    }

    const outputWindow: OutputWindowPort = {
      open: () => {
        events.push('output:open')
      },
      close: () => {
        events.push('output:close')
      },
    }

    let stage = Stage.create()
    stage = await assignAudioTrack(stage, { filePicker, audioEngine })
    stage = await playAudio(stage, audioEngine)
    expect(stage.audioChannel.playing).toBe(true)

    stage = setAudioVolume(stage, 45, audioEngine)
    expect(stage.audioChannel.volume.value).toBe(45)

    stage = setAudioLoop(stage, false, audioEngine)
    expect(stage.audioChannel.loop).toBe(false)

    stage = pauseAudio(stage, audioEngine)
    expect(stage.audioChannel.playing).toBe(false)

    stage = await openOutput(stage, outputWindow)
    expect(stage.outputOpen).toBe(true)

    stage = await closeOutput(stage, outputWindow)
    expect(stage.outputOpen).toBe(false)

    expect(events).toEqual([
      'load:bagimu-negeri.mp3',
      'play:true',
      'volume:45',
      'loop:false',
      'pause',
      'output:open',
      'output:close',
    ])
  })

  it('menyimpan dan memuat ulang preset via repository tiruan', async () => {
    const store = new Map<string, Preset>()
    const repository: PresetRepositoryPort = {
      list: async () => [...store.values()],
      save: async (preset) => {
        store.set(preset.id, preset)
      },
      load: async (id) => store.get(id) ?? null,
      remove: async (id) => {
        store.delete(id)
      },
    }

    const stage = Stage.create().addSlot().renameSlot(Stage.create().slots[0].id, 'Sambutan')
    await savePreset(stage, { id: 'preset-1', name: 'Rapat Pleno' }, repository)

    const loaded = await loadPreset('preset-1', repository)
    expect(loaded).not.toBeNull()
    expect(loaded?.slots).toHaveLength(2)
    expect(loaded?.slots[0].name).toBe('Sambutan')
    expect(loaded?.outputOpen).toBe(false)
  })

  it('menyimpan layoutMode, playlist musik, dan melaporkan file hilang saat muat preset', async () => {
    const store = new Map<string, Preset>()
    const repository: PresetRepositoryPort = {
      list: async () => [...store.values()],
      save: async (preset) => {
        store.set(preset.id, preset)
      },
      load: async (id) => {
        const found = store.get(id)
        return found ? { ...found, missingFiles: ['materi-hilang.pdf'] } : null
      },
      remove: async (id) => {
        store.delete(id)
      },
    }

    const audioEngine: AudioEnginePort = {
      loadTrack: () => {},
      setSlotVolume: () => {},
      setChannelVolume: () => {},
      playChannel: () => {},
      pauseChannel: () => {},
    }

    const filePicker: FilePickerPort = {
      pickMedia: async () => null,
      pickAudio: async () => null,
      pickAudioList: async () => [
        { fileName: 'lagu-1.mp3', location: 'C:/audio/lagu-1.mp3' },
        { fileName: 'lagu-2.mp3', location: 'C:/audio/lagu-2.mp3' },
      ],
    }

    let stage = Stage.create()
    stage = setLayoutMode(stage, 'spotlight')
    stage = await addAudioTracks(stage, { filePicker, audioEngine })
    stage = await nextAudioTrack(stage, audioEngine)

    expect(stage.layoutMode).toBe('spotlight')
    expect(stage.audioChannel.playlist).toHaveLength(2)
    expect(stage.audioChannel.currentTrackIndex).toBe(1)

    await savePreset(stage, { id: 'preset-2', name: 'Seminar Nasional' }, repository)
    const report = await loadPresetWithReport('preset-2', repository)

    expect(report?.stage.layoutMode).toBe('spotlight')
    expect(report?.stage.audioChannel.playlist).toHaveLength(2)
    expect(report?.stage.audioChannel.currentTrackIndex).toBe(1)
    expect(report?.missingFiles).toEqual(['materi-hilang.pdf'])
  })
})
