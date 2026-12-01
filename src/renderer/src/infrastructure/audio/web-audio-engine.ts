import type { AudioEnginePort } from '../../application/ports/audio-engine.port'
import type { AudioTrack } from '../../domain/entities/audio-channel'

interface SlotAudioChain {
  element: HTMLMediaElement
  gainNode: GainNode
}

export class WebAudioEngine implements AudioEnginePort {
  private context: AudioContext | null = null
  private readonly elementSources = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>()
  private readonly slotChains = new Map<string, SlotAudioChain>()
  private readonly slotVolumes = new Map<string, number>()

  private channelAudio: HTMLAudioElement | null = null
  private channelGain: GainNode | null = null
  private channelVolume = 80
  private onEndedCallback: (() => void) | null = null

  setOnTrackEnded(callback: (() => void) | null): void {
    this.onEndedCallback = callback
  }

  attachSlotElement(slotId: string, element: HTMLMediaElement): void {
    const existing = this.slotChains.get(slotId)
    if (existing?.element === element) {
      return
    }

    const ctx = this.ensureContext()
    if (!ctx) {
      const vol = this.slotVolumes.get(slotId) ?? 100
      element.volume = clampGain(vol)
      return
    }

    let source = this.elementSources.get(element)
    if (!source) {
      source = ctx.createMediaElementSource(element)
      this.elementSources.set(element, source)
    } else {
      source.disconnect()
    }

    const gainNode = ctx.createGain()
    const vol = this.slotVolumes.get(slotId) ?? 100
    gainNode.gain.value = clampGain(vol)
    source.connect(gainNode)
    gainNode.connect(ctx.destination)

    this.slotChains.set(slotId, { element, gainNode })
  }

  detachSlotElement(slotId: string): void {
    const chain = this.slotChains.get(slotId)
    if (chain) {
      chain.gainNode.disconnect()
      this.slotChains.delete(slotId)
    }
  }

  async loadTrack(track: AudioTrack): Promise<void> {
    const audio = this.ensureChannelAudio()
    audio.pause()
    audio.src = track.location
    audio.load()
  }

  setSlotVolume(slotId: string, volume: number): void {
    this.slotVolumes.set(slotId, volume)
    const chain = this.slotChains.get(slotId)
    if (!chain) return

    if (this.context) {
      chain.gainNode.gain.setValueAtTime(clampGain(volume), this.context.currentTime)
    } else {
      chain.element.volume = clampGain(volume)
    }
  }

  setChannelVolume(volume: number): void {
    this.channelVolume = volume
    if (this.channelGain && this.context) {
      this.channelGain.gain.setValueAtTime(clampGain(volume), this.context.currentTime)
    } else if (this.channelAudio) {
      this.channelAudio.volume = clampGain(volume)
    }
  }

  async playChannel(loop = true): Promise<void> {
    const ctx = this.ensureContext()
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume()
    }

    const audio = this.ensureChannelAudio()
    audio.loop = loop
    if (!audio.src) return
    await audio.play()
  }

  pauseChannel(): void {
    this.channelAudio?.pause()
  }

  setChannelLoop(loop: boolean): void {
    if (this.channelAudio) {
      this.channelAudio.loop = loop
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context
    if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') {
      return null
    }
    this.context = new window.AudioContext()
    return this.context
  }

  private ensureChannelAudio(): HTMLAudioElement {
    if (this.channelAudio) {
      return this.channelAudio
    }

    const audio = new Audio()
    audio.preload = 'auto'
    audio.addEventListener('ended', () => {
      this.onEndedCallback?.()
    })
    this.channelAudio = audio

    const ctx = this.ensureContext()
    if (ctx) {
      const source = ctx.createMediaElementSource(audio)
      this.elementSources.set(audio, source)
      const gain = ctx.createGain()
      gain.gain.value = clampGain(this.channelVolume)
      source.connect(gain)
      gain.connect(ctx.destination)
      this.channelGain = gain
    } else {
      audio.volume = clampGain(this.channelVolume)
    }

    return audio
  }
}

function clampGain(volumePercent: number): number {
  if (!Number.isFinite(volumePercent)) return 0
  return Math.min(1, Math.max(0, volumePercent / 100))
}
