import type { OutputWindowPort } from '../../application/ports/output-window.port'
import { OverlayOutputWindow } from './overlay-output-window'

export class ElectronOutputWindow implements OutputWindowPort {
  private readonly overlayFallback = new OverlayOutputWindow()
  private externalOpen = false

  async open(displayId?: number | null): Promise<void> {
    if (typeof displayId === 'number' && window.mimbarApi) {
      await window.mimbarApi.openExternalOutput(displayId)
      this.externalOpen = true
      return
    }
    this.externalOpen = false
    await this.overlayFallback.open()
  }

  async close(): Promise<void> {
    if (this.externalOpen && window.mimbarApi) {
      await window.mimbarApi.closeExternalOutput()
      this.externalOpen = false
    }
    await this.overlayFallback.close()
  }
}

