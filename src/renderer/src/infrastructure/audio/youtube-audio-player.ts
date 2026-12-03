interface YtPlayerInstance {
  loadVideoById: (videoId: string) => void
  cueVideoById: (videoId: string) => void
  playVideo: () => void
  pauseVideo: () => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  setVolume: (volume: number) => void
  unMute: () => void
  getCurrentTime: () => number
  getDuration: () => number
  destroy: () => void
}

interface YtNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number
      width?: string | number
      videoId?: string
      host?: string
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: () => void
        onStateChange?: (event: { data: number }) => void
        onError?: (event: { data: number }) => void
      }
    },
  ) => YtPlayerInstance
}

declare global {
  interface Window {
    YT?: YtNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

const YT_STATE_ENDED = 0
const YT_STATE_PLAYING = 1
const YT_STATE_PAUSED = 2
const YT_STATE_CUED = 5

export class YouTubeAudioPlayer {
  private player: YtPlayerInstance | null = null
  private playerReady = false
  private pendingVideoId: string | null = null
  private pendingAutoPlay = false
  private shouldBePlaying = false
  private loop = true
  private volume = 80
  private progressTimer: number | null = null
  private initPromise: Promise<void> | null = null

  private onProgress: ((currentTime: number, duration: number) => void) | null = null
  private onEnded: (() => void) | null = null
  private onError: ((message: string) => void) | null = null

  setCallbacks(callbacks: {
    onProgress?: (currentTime: number, duration: number) => void
    onEnded?: () => void
    onError?: (message: string) => void
  }): void {
    this.onProgress = callbacks.onProgress ?? null
    this.onEnded = callbacks.onEnded ?? null
    this.onError = callbacks.onError ?? null
  }

  async load(videoId: string): Promise<void> {
    this.pendingVideoId = videoId
    this.pendingAutoPlay = false
    this.shouldBePlaying = false
    await this.ensurePlayer()
    if (this.player && this.playerReady) {
      this.player.cueVideoById(videoId)
      this.player.unMute()
      this.player.setVolume(this.volume)
      this.onProgress?.(0, 0)
    }
  }

  async play(loop: boolean): Promise<void> {
    this.loop = loop
    this.pendingAutoPlay = true
    this.shouldBePlaying = true
    await this.ensurePlayer()
    if (this.player && this.playerReady) {
      this.player.unMute()
      this.player.setVolume(this.volume)
      this.player.playVideo()
      this.startProgressPolling()
    }
  }

  pause(): void {
    this.pendingAutoPlay = false
    this.shouldBePlaying = false
    this.stopProgressPolling()
    if (this.player && this.playerReady) {
      this.player.pauseVideo()
    }
  }

  destroy(): void {
    this.pendingAutoPlay = false
    this.shouldBePlaying = false
    this.pendingVideoId = null
    this.stopProgressPolling()
    this.playerReady = false
    this.initPromise = null
    if (this.player) {
      try {
        this.player.pauseVideo()
        this.player.destroy()
      } catch {
        // Abaikan jika player sudah terhapus
      }
      this.player = null
    }
    const hostEl =
      typeof document !== 'undefined' ? document.getElementById('mimbar-yt-audio-host') : null
    if (hostEl) {
      hostEl.innerHTML = ''
    }
    this.onProgress?.(0, 0)
  }

  setVolume(volumePercent: number): void {
    this.volume = Math.min(100, Math.max(0, Math.round(volumePercent)))
    if (this.player && this.playerReady) {
      this.player.setVolume(this.volume)
    }
  }

  setLoop(loop: boolean): void {
    this.loop = loop
  }

  seekTo(seconds: number): void {
    const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0)
    if (this.player && this.playerReady) {
      this.player.seekTo(safe, true)
      const duration = this.player.getDuration() || 0
      this.onProgress?.(safe, duration)
    }
  }

  private async ensurePlayer(): Promise<void> {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    if (this.player && this.playerReady) return
    if (this.initPromise) {
      await this.initPromise
      return
    }

    this.initPromise = new Promise<void>((resolve, reject) => {
      const mountPlayer = () => {
        if (!window.YT?.Player) {
          reject(new Error('YouTube Player API tidak tersedia.'))
          return
        }

        let hostEl = document.getElementById('mimbar-yt-audio-host')
        if (!hostEl) {
          hostEl = document.createElement('div')
          hostEl.id = 'mimbar-yt-audio-host'
          hostEl.setAttribute('aria-hidden', 'true')
          hostEl.style.position = 'fixed'
          hostEl.style.right = '0'
          hostEl.style.bottom = '0'
          hostEl.style.width = '240px'
          hostEl.style.height = '135px'
          hostEl.style.opacity = '0.001'
          hostEl.style.zIndex = '-1'
          hostEl.style.pointerEvents = 'none'
          document.body.appendChild(hostEl)
        }

        const inner = document.createElement('div')
        hostEl.innerHTML = ''
        hostEl.appendChild(inner)

        this.player = new window.YT.Player(inner, {
          width: '240',
          height: '135',
          videoId: this.pendingVideoId ?? undefined,
          playerVars: {
            autoplay: this.pendingAutoPlay ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
          },
          events: {
            onReady: () => {
              this.playerReady = true
              this.player?.unMute()
              this.player?.setVolume(this.volume)
              if (this.pendingVideoId) {
                if (this.pendingAutoPlay || this.shouldBePlaying) {
                  this.player?.loadVideoById(this.pendingVideoId)
                  this.startProgressPolling()
                } else {
                  this.player?.cueVideoById(this.pendingVideoId)
                }
              }
              resolve()
            },
            onStateChange: (event) => {
              if (event.data === YT_STATE_CUED && this.shouldBePlaying) {
                this.player?.unMute()
                this.player?.setVolume(this.volume)
                this.player?.playVideo()
                this.startProgressPolling()
              } else if (event.data === YT_STATE_PLAYING) {
                this.player?.unMute()
                this.player?.setVolume(this.volume)
                this.startProgressPolling()
                this.emitProgressOnce()
              } else if (event.data === YT_STATE_PAUSED) {
                this.stopProgressPolling()
                this.emitProgressOnce()
              } else if (event.data === YT_STATE_ENDED) {
                this.stopProgressPolling()
                if (this.loop) {
                  this.player?.seekTo(0, true)
                  this.player?.playVideo()
                } else {
                  this.onEnded?.()
                }
              }
            },
            onError: () => {
              this.stopProgressPolling()
              this.onError?.(
                'Video YouTube ini membatasi pemutaran embed atau koneksi terputus. Coba gunakan tombol Unduh Offline.',
              )
            },
          },
        })
      }

      if (window.YT?.Player) {
        mountPlayer()
        return
      }

      const previousReady = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        previousReady?.()
        mountPlayer()
      }

      if (!document.querySelector('script[data-mimbar-yt-api="1"]')) {
        const script = document.createElement('script')
        script.src = 'https://www.youtube.com/iframe_api'
        script.async = true
        script.dataset.mimbarYtApi = '1'
        script.onerror = () => {
          this.initPromise = null
          reject(new Error('Gagal memuat pemutar YouTube. Periksa koneksi internet Anda.'))
        }
        document.head.appendChild(script)
      }
    })

    await this.initPromise
  }

  private emitProgressOnce(): void {
    if (!this.player || !this.playerReady) return
    const current = this.player.getCurrentTime()
    const duration = this.player.getDuration()
    if (Number.isFinite(current) && Number.isFinite(duration)) {
      this.onProgress?.(current, duration)
    }
  }

  private startProgressPolling(): void {
    this.stopProgressPolling()
    this.progressTimer = window.setInterval(() => {
      this.emitProgressOnce()
    }, 300)
  }

  private stopProgressPolling(): void {
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer)
      this.progressTimer = null
    }
  }
}
