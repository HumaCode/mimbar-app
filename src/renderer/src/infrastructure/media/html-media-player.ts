import type { MediaPlayerPort } from '../../application/ports/media-player.port'
import type { Slot } from '../../domain/entities/slot'
import type { WebAudioEngine } from '../audio/web-audio-engine'

export class HtmlMediaPlayer implements MediaPlayerPort {
  private readonly videoElements = new Map<string, HTMLVideoElement>()
  private readonly loadedLocations = new Map<string, string>()
  private readonly audioEngine?: WebAudioEngine

  constructor(audioEngine?: WebAudioEngine) {
    this.audioEngine = audioEngine
  }

  registerVideoElement(slotId: string, element: HTMLVideoElement | null): void {
    if (!element) {
      this.videoElements.delete(slotId)
      this.audioEngine?.detachSlotElement(slotId)
      return
    }

    element.loop = true
    element.playsInline = true
    this.videoElements.set(slotId, element)
    this.audioEngine?.attachSlotElement(slotId, element)
  }

  load(slot: Slot): void {
    if (!slot.media) return
    this.loadedLocations.set(slot.id.value, slot.media.location)

    const video = this.videoElements.get(slot.id.value)
    if (video && slot.media.type === 'video' && video.src !== slot.media.location) {
      video.src = slot.media.location
      video.loop = true
      video.load()
    }
  }

  async play(slotId: string): Promise<void> {
    const video = this.videoElements.get(slotId)
    if (!video) return
    video.loop = true
    if (video.paused) {
      await video.play()
    }
  }

  pause(slotId: string): void {
    const video = this.videoElements.get(slotId)
    if (!video) return
    video.pause()
  }

  dispose(slotId: string): void {
    const video = this.videoElements.get(slotId)
    if (video) {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    this.videoElements.delete(slotId)
    this.loadedLocations.delete(slotId)
    this.audioEngine?.detachSlotElement(slotId)
  }

  getLoadedLocation(slotId: string): string | undefined {
    return this.loadedLocations.get(slotId)
  }
}

