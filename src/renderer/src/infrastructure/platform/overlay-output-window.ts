import type { OutputWindowPort } from '../../application/ports/output-window.port'

export class OverlayOutputWindow implements OutputWindowPort {
  async open(): Promise<void> {
    if (typeof document === 'undefined') return
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen().catch(() => {
        // Jika fullscreen ditolak browser, overlay output tetap tampil dalam jendela
      })
    }
  }

  async close(): Promise<void> {
    if (typeof document === 'undefined') return
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen().catch(() => {
        // Abaikan jika sudah keluar dari mode fullscreen
      })
    }
  }
}

