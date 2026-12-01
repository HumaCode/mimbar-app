import type { AudioEnginePort } from './application/ports/audio-engine.port'
import type { FilePickerPort } from './application/ports/file-picker.port'
import type { MediaPlayerPort } from './application/ports/media-player.port'
import type { OutputWindowPort } from './application/ports/output-window.port'
import type { PresetRepositoryPort } from './application/ports/preset-repository.port'
import { ColumnsLayoutCalculator, type LayoutCalculator } from './domain/services/layout-calculator'
import { WebAudioEngine } from './infrastructure/audio/web-audio-engine'
import { HtmlMediaPlayer } from './infrastructure/media/html-media-player'
import { PdfRenderer } from './infrastructure/media/pdf-renderer'
import { ElectronPresetRepository } from './infrastructure/persistence/electron-preset-repository'
import { MemoryPresetRepository } from './infrastructure/persistence/memory-preset-repository'
import { ElectronFilePicker } from './infrastructure/platform/electron-file-picker'
import { ElectronOutputWindow } from './infrastructure/platform/electron-output-window'
import { OverlayOutputWindow } from './infrastructure/platform/overlay-output-window'
import { WebFilePicker } from './infrastructure/platform/web-file-picker'

export interface AppContainer {
  audioEngine: WebAudioEngine & AudioEnginePort
  mediaPlayer: HtmlMediaPlayer & MediaPlayerPort
  pdfRenderer: PdfRenderer
  filePicker: FilePickerPort
  outputWindow: OutputWindowPort
  presetRepository: PresetRepositoryPort
  layoutCalculator: LayoutCalculator
}

export function createAppContainer(): AppContainer {
  const isElectron = typeof window !== 'undefined' && Boolean(window.mimbarApi)

  const audioEngine = new WebAudioEngine()
  const mediaPlayer = new HtmlMediaPlayer(audioEngine)
  const pdfRenderer = new PdfRenderer()
  const filePicker = isElectron ? new ElectronFilePicker() : new WebFilePicker()
  const outputWindow = isElectron ? new ElectronOutputWindow() : new OverlayOutputWindow()
  const presetRepository = isElectron
    ? new ElectronPresetRepository()
    : new MemoryPresetRepository()
  const layoutCalculator = new ColumnsLayoutCalculator()

  return {
    audioEngine,
    mediaPlayer,
    pdfRenderer,
    filePicker,
    outputWindow,
    presetRepository,
    layoutCalculator,
  }
}
