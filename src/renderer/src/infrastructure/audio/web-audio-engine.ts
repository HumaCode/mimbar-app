import type { AudioEnginePort } from '../../application/ports/audio-engine.port'
import type { AudioTrack } from '../../domain/entities/audio-channel'

interface SlotAudioChain {
  element: HTMLMediaElement
}

export class WebAudioEngine implements AudioEnginePort {
  private readonly slotChains = new Map<string, SlotAudioChain>()
  private readonly slotVolumes = new Map<string, number>()
  private readonly slotDevices = new Map<string, string>()

  private channelAudio: HTMLAudioElement | null = null
  private channelVolume = 80
  private channelDeviceId?: string
  private onEndedCallback: (() => void) | null = null

  setOnTrackEnded(callback: (() => void) | null): void {
    this.onEndedCallback = callback
  }

  attachSlotElement(slotId: string, element: HTMLMediaElement): void {
    const vol = this.slotVolumes.get(slotId) ?? 100
    element.muted = false
    element.volume = clampGain(vol)
    this.slotChains.set(slotId, { element })

    const deviceId = this.slotDevices.get(slotId)
    if (deviceId) {
      void applySinkId(element, deviceId)
    }
  }

  detachSlotElement(slotId: string): void {
    this.slotChains.delete(slotId)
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
    chain.element.volume = clampGain(volume)
  }

  async setSlotAudioDevice(slotId: string, deviceId?: string): Promise<void> {
    if (deviceId) {
      this.slotDevices.set(slotId, deviceId)
    } else {
      this.slotDevices.delete(slotId)
    }
    const chain = this.slotChains.get(slotId)
    if (chain) {
      await applySinkId(chain.element, deviceId ?? '')
    }
  }

  async setChannelAudioDevice(deviceId?: string): Promise<void> {
    this.channelDeviceId = deviceId || undefined
    if (this.channelAudio) {
      await applySinkId(this.channelAudio, this.channelDeviceId ?? '')
    }
  }

  setChannelVolume(volume: number): void {
    this.channelVolume = volume
    if (this.channelAudio) {
      this.channelAudio.volume = clampGain(volume)
    }
  }

  async playChannel(loop = true): Promise<void> {
    const audio = this.ensureChannelAudio()
    audio.loop = loop
    audio.volume = clampGain(this.channelVolume)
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

  private ensureChannelAudio(): HTMLAudioElement {
    if (this.channelAudio) {
      return this.channelAudio
    }

    const audio = new Audio()
    audio.preload = 'auto'
    audio.volume = clampGain(this.channelVolume)
    audio.addEventListener('ended', () => {
      this.onEndedCallback?.()
    })
    this.channelAudio = audio
    if (this.channelDeviceId) {
      void applySinkId(audio, this.channelDeviceId)
    }

    return audio
  }
}

function clampGain(volumePercent: number): number {
  if (!Number.isFinite(volumePercent)) return 0
  return Math.min(1, Math.max(0, volumePercent / 100))
}

async function applySinkId(element: HTMLMediaElement, deviceId: string): Promise<void> {
  const sinkable = element as HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> }
  if (typeof sinkable.setSinkId === 'function') {
    await sinkable.setSinkId(deviceId).catch(() => {
      // Abaikan jika perangkat audio tidak lagi tersedia
    })
  }
}

export async function listAudioOutputDevices(): Promise<
  Array<{ deviceId: string; label: string }>
> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return []
  }
  const devices = await navigator.mediaDevices.enumerateDevices()
  return devices
    .filter((device) => device.kind === 'audiooutput')
    .map((device, index) => ({
      deviceId: device.deviceId,
      label: device.label || `Perangkat Audio ${index + 1}`,
    }))
}
