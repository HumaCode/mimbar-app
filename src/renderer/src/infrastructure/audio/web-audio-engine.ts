import type { AudioEnginePort } from '../../application/ports/audio-engine.port'
import type { AudioTrack } from '../../domain/entities/audio-channel'
import { YouTubeAudioPlayer } from './youtube-audio-player'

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
  private activeChannelMode: 'local' | 'youtube' = 'local'
  private youtubePlayer: YouTubeAudioPlayer | null = null
  private onEndedCallback: (() => void) | null = null
  private onProgressCallback: ((currentTime: number, duration: number) => void) | null = null
  private onErrorCallback: ((message: string) => void) | null = null
  private lastProgressReportAt = 0

  setOnTrackEnded(callback: (() => void) | null): void {
    this.onEndedCallback = callback
  }

  setOnChannelProgress(callback: ((currentTime: number, duration: number) => void) | null): void {
    this.onProgressCallback = callback
  }

  setOnChannelError(callback: ((message: string) => void) | null): void {
    this.onErrorCallback = callback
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
    if (track.location.startsWith('youtube:')) {
      this.activeChannelMode = 'youtube'
      this.channelAudio?.pause()
      const videoId = track.location.slice('youtube:'.length)
      const yt = this.ensureYouTubePlayer()
      yt.setVolume(this.channelVolume)
      await yt.load(videoId)
      return
    }

    this.activeChannelMode = 'local'
    this.youtubePlayer?.destroy()
    this.youtubePlayer = null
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
    this.youtubePlayer?.setVolume(volume)
  }

  async playChannel(loop = true): Promise<void> {
    if (this.activeChannelMode === 'youtube') {
      const yt = this.ensureYouTubePlayer()
      yt.setVolume(this.channelVolume)
      await yt.play(loop)
      return
    }
    const audio = this.ensureChannelAudio()
    audio.loop = loop
    audio.volume = clampGain(this.channelVolume)
    if (!audio.src) return
    await audio.play()
  }

  pauseChannel(): void {
    if (this.activeChannelMode === 'youtube') {
      this.youtubePlayer?.pause()
      return
    }
    this.channelAudio?.pause()
  }

  stopChannel(): void {
    this.activeChannelMode = 'local'
    if (this.youtubePlayer) {
      this.youtubePlayer.destroy()
      this.youtubePlayer = null
    }
    if (this.channelAudio) {
      this.channelAudio.pause()
      this.channelAudio.removeAttribute('src')
      this.channelAudio.load()
    }
    this.onProgressCallback?.(0, 0)
  }

  setChannelLoop(loop: boolean): void {
    if (this.channelAudio) {
      this.channelAudio.loop = loop
    }
    this.youtubePlayer?.setLoop(loop)
  }

  seekChannel(timeSeconds: number): void {
    if (this.activeChannelMode === 'youtube') {
      this.youtubePlayer?.seekTo(timeSeconds)
      return
    }
    if (!this.channelAudio) return
    const duration = Number.isFinite(this.channelAudio.duration) ? this.channelAudio.duration : 0
    const safeTime = Math.max(0, Number.isFinite(timeSeconds) ? timeSeconds : 0)
    const clamped = duration > 0 ? Math.min(safeTime, duration) : safeTime
    this.channelAudio.currentTime = clamped
    this.onProgressCallback?.(clamped, duration)
  }

  private ensureYouTubePlayer(): YouTubeAudioPlayer {
    if (this.youtubePlayer) {
      return this.youtubePlayer
    }
    const yt = new YouTubeAudioPlayer()
    yt.setCallbacks({
      onProgress: (currentTime, duration) => {
        this.onProgressCallback?.(currentTime, duration)
      },
      onEnded: () => {
        this.onEndedCallback?.()
      },
      onError: (message) => {
        this.onErrorCallback?.(message)
      },
    })
    this.youtubePlayer = yt
    return yt
  }

  private ensureChannelAudio(): HTMLAudioElement {
    if (this.channelAudio) {
      return this.channelAudio
    }

    const audio = new Audio()
    audio.preload = 'auto'
    audio.volume = clampGain(this.channelVolume)
    const emitProgress = () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0
      const currentTime = Number.isFinite(audio.currentTime) ? audio.currentTime : 0
      this.onProgressCallback?.(currentTime, duration)
    }
    audio.addEventListener('loadedmetadata', emitProgress)
    audio.addEventListener('durationchange', emitProgress)
    audio.addEventListener('timeupdate', () => {
      const now = Date.now()
      if (now - this.lastProgressReportAt < 250) return
      this.lastProgressReportAt = now
      emitProgress()
    })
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
