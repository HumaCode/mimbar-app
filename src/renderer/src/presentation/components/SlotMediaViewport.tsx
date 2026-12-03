import { useEffect, useRef, useState } from 'react'
import type { SlotDto } from '../../application/dto/stage.dto'
import { useStageStore } from '../store/stage.store'

interface SlotMediaViewportProps {
  slot: SlotDto
  mode: 'preview' | 'output'
  desktopBackgroundUrl?: string | null
  onScrollRatioChange?: (leftRatio: number, topRatio: number) => void
  onToggleVideo?: () => void
  onVideoMetrics?: (currentTime: number, duration: number) => void
}

export function SlotMediaViewport({
  slot,
  mode,
  desktopBackgroundUrl,
  onScrollRatioChange,
  onToggleVideo,
  onVideoMetrics,
}: SlotMediaViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const isApplyingSyncedScrollRef = useRef(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null)
  const hoveringVideoRef = useRef(false)
  const previewPaintedForRef = useRef<string | null>(null)
  const lastAppliedSeekSeqRef = useRef<number>(0)
  const lastMetricsReportAtRef = useRef<number>(0)
  const [mediaErrorState, setMediaErrorState] = useState<{
    location: string
    message: string
  } | null>(null)
  const [videoDurationState, setVideoDurationState] = useState<{
    location: string
    duration: number
  } | null>(null)
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  })

  const pdfRenderer = useStageStore((state) => state.container.pdfRenderer)
  const mediaPlayer = useStageStore((state) => state.container.mediaPlayer)
  const audioEngine = useStageStore((state) => state.container.audioEngine)
  const setSlotPdfTotalPages = useStageStore((state) => state.setSlotPdfTotalPages)
  const toggleSlotVideo = useStageStore((state) => state.toggleSlotVideo)
  const setSlotScroll = useStageStore((state) => state.setSlotScroll)
  const reportSlotVideoMetrics = useStageStore((state) => state.reportSlotVideoMetrics)

  const handleContainerScroll = () => {
    if (isApplyingSyncedScrollRef.current) return
    const el = scrollContainerRef.current
    if (!el) return
    const maxLeft = Math.max(0, el.scrollWidth - el.clientWidth)
    const maxTop = Math.max(0, el.scrollHeight - el.clientHeight)
    const leftRatio = maxLeft > 0 ? el.scrollLeft / maxLeft : 0
    const topRatio = maxTop > 0 ? el.scrollTop / maxTop : 0
    if (onScrollRatioChange) {
      onScrollRatioChange(leftRatio, topRatio)
    } else if (mode === 'preview') {
      setSlotScroll(slot.id, leftRatio, topRatio)
    }
  }

  useEffect(() => {
    if (mode !== 'output') return
    const el = scrollContainerRef.current
    if (!el) return
    const maxLeft = Math.max(0, el.scrollWidth - el.clientWidth)
    const maxTop = Math.max(0, el.scrollHeight - el.clientHeight)
    const targetLeft = (slot.scrollLeftRatio ?? 0) * maxLeft
    const targetTop = (slot.scrollTopRatio ?? 0) * maxTop

    if (Math.abs(el.scrollLeft - targetLeft) < 2 && Math.abs(el.scrollTop - targetTop) < 2) {
      return
    }

    isApplyingSyncedScrollRef.current = true
    el.scrollLeft = targetLeft
    el.scrollTop = targetTop
    requestAnimationFrame(() => {
      isApplyingSyncedScrollRef.current = false
    })
  }, [
    mode,
    slot.fitMode,
    slot.page,
    slot.rotation,
    slot.scrollLeftRatio,
    slot.scrollTopRatio,
    slot.zoom,
  ])

  const media = slot.media
  const mediaError =
    media && mediaErrorState?.location === media.location ? mediaErrorState.message : null

  useEffect(() => {
    const el = containerRef.current
    if (!el || media?.type !== 'pdf') return

    const updateSize = () => {
      const rect = el.getBoundingClientRect()
      setContainerSize({
        width: Math.floor(rect.width),
        height: Math.floor(rect.height),
      })
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [media?.type])

  useEffect(() => {
    if (media?.type !== 'pdf' || !canvasRef.current) return
    if (containerSize.width <= 0 || containerSize.height <= 0) return

    let cancelled = false
    void pdfRenderer
      .renderPage({
        location: media.location,
        page: slot.page,
        canvas: canvasRef.current,
        maxWidth: containerSize.width,
        maxHeight: containerSize.height,
        zoom: slot.zoom,
        rotation: slot.rotation,
        fitMode: slot.fitMode,
      })
      .then(({ totalPages }) => {
        if (!cancelled) {
          setMediaErrorState(null)
          if (mode === 'preview') {
            setSlotPdfTotalPages(slot.id, totalPages)
          }
        }
      })
      .catch((error) => {
        console.error('[MIMBAR] Gagal memuat PDF:', error)
        if (!cancelled) {
          setMediaErrorState({
            location: media.location,
            message:
              'Gagal memuat dokumen PDF. Periksa apakah file masih tersedia atau tidak rusak.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [
    containerSize.height,
    containerSize.width,
    media?.location,
    media?.type,
    mode,
    pdfRenderer,
    setSlotPdfTotalPages,
    slot.fitMode,
    slot.id,
    slot.page,
    slot.rotation,
    slot.zoom,
  ])

  useEffect(() => {
    if (mode !== 'output' || media?.type !== 'video') return
    const videoEl = videoRef.current
    if (!videoEl) return

    mediaPlayer.registerVideoElement(slot.id, videoEl)
    if (slot.active && !slot.videoPaused) {
      void mediaPlayer.play(slot.id).catch(() => {
        // Autoplay bisa tertunda jika belum ada interaksi
      })
    } else {
      mediaPlayer.pause(slot.id)
    }

    return () => {
      mediaPlayer.registerVideoElement(slot.id, null)
    }
  }, [media?.location, media?.type, mediaPlayer, mode, slot.active, slot.id, slot.videoPaused])

  useEffect(() => {
    if (mode !== 'output' || media?.type !== 'video') return
    audioEngine.setSlotVolume(slot.id, slot.volume)
  }, [audioEngine, media?.type, mode, slot.id, slot.volume])

  useEffect(() => {
    if (mode !== 'output' || media?.type !== 'video') return
    void audioEngine.setSlotAudioDevice?.(slot.id, slot.audioDeviceId)
  }, [audioEngine, media?.type, mode, slot.audioDeviceId, slot.id])

  useEffect(() => {
    if (
      mode !== 'output' ||
      media?.type !== 'video' ||
      media.location.startsWith('youtube:') ||
      !slot.videoSeek
    ) {
      return
    }
    if (slot.videoSeek.seq === lastAppliedSeekSeqRef.current) return
    lastAppliedSeekSeqRef.current = slot.videoSeek.seq

    const videoEl = videoRef.current
    if (!videoEl) return
    const maxTime =
      Number.isFinite(videoEl.duration) && videoEl.duration > 0
        ? videoEl.duration
        : slot.videoSeek.time
    videoEl.currentTime = Math.min(Math.max(0, slot.videoSeek.time), maxTime)
  }, [media?.location, media?.type, mode, slot.videoSeek])

  useEffect(() => {
    if (mode !== 'output' || media?.type !== 'video' || !media.location.startsWith('youtube:')) {
      return
    }
    const win = ytIframeRef.current?.contentWindow
    if (!win) return

    const sendYt = (func: string, args: unknown[] = []) => {
      win.postMessage(JSON.stringify({ event: 'command', func, args }), '*')
    }

    sendYt('setVolume', [slot.volume])
    if (slot.active && !slot.videoPaused) {
      sendYt('unMute')
      sendYt('playVideo')
    } else {
      sendYt('pauseVideo')
    }
  }, [media?.location, media?.type, mode, slot.active, slot.videoPaused, slot.volume])

  useEffect(() => {
    if (
      mode !== 'output' ||
      media?.type !== 'video' ||
      !media.location.startsWith('youtube:') ||
      !slot.videoSeek
    ) {
      return
    }
    if (slot.videoSeek.seq === lastAppliedSeekSeqRef.current) return
    lastAppliedSeekSeqRef.current = slot.videoSeek.seq
    const win = ytIframeRef.current?.contentWindow
    if (!win) return
    win.postMessage(
      JSON.stringify({ event: 'command', func: 'seekTo', args: [slot.videoSeek.time, true] }),
      '*',
    )
  }, [media?.location, media?.type, mode, slot.videoSeek])

  if (!media) {
    if (mode === 'output' && desktopBackgroundUrl) {
      return (
        <img
          src={desktopBackgroundUrl}
          alt="Latar belakang desktop"
          decoding="async"
          style={{ imageRendering: 'auto' }}
          className="h-full w-full select-none object-cover"
        />
      )
    }
    return (
      <div className="flex h-full w-full items-center justify-center rounded-lg bg-[var(--mimbar-surface)] p-4 text-center text-xs text-[var(--mimbar-text-muted)]">
        Belum ada materi dipilih
      </div>
    )
  }

  if (mediaError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] p-4 text-center">
        <p className="text-xs font-medium text-[var(--mimbar-text)]">Berkas tidak dapat dimuat</p>
        <p className="mt-1 text-xs text-[var(--mimbar-text-muted)]">{mediaError}</p>
      </div>
    )
  }

  const isScrollable = slot.zoom > 1 || slot.fitMode === 'width'

  if (media.type === 'pdf') {
    return (
      <div
        ref={(el) => {
          containerRef.current = el
          scrollContainerRef.current = el
        }}
        onScroll={handleContainerScroll}
        className={`flex h-full w-full ${
          isScrollable
            ? 'items-start justify-center overflow-auto'
            : 'items-center justify-center overflow-hidden'
        }`}
      >
        <canvas ref={canvasRef} className="shrink-0 rounded shadow-xs" />
      </div>
    )
  }

  const mediaTransform =
    slot.zoom !== 1 || slot.rotation !== 0
      ? {
          transform: `scale(${slot.zoom}) rotate(${slot.rotation}deg)`,
          transformOrigin: 'center center',
        }
      : undefined

  if (media.type === 'image') {
    const isZoomedImage = slot.zoom > 1
    return (
      <div
        ref={scrollContainerRef}
        onScroll={handleContainerScroll}
        className={`flex h-full w-full ${
          isZoomedImage
            ? 'items-start justify-start overflow-auto'
            : 'items-center justify-center overflow-hidden'
        }`}
      >
        <img
          src={media.location}
          alt={slot.name}
          style={
            isZoomedImage
              ? {
                  width: `${slot.zoom * 100}%`,
                  height: `${slot.zoom * 100}%`,
                  transform: slot.rotation !== 0 ? `rotate(${slot.rotation}deg)` : undefined,
                  transformOrigin: 'center center',
                }
              : mediaTransform
          }
          className={`${
            isZoomedImage
              ? 'max-h-none max-w-none shrink-0'
              : mode === 'output'
                ? 'h-full w-full'
                : 'max-h-full max-w-full'
          } object-contain transition-transform duration-150`}
          onError={() =>
            setMediaErrorState({
              location: media.location,
              message: 'Gambar tidak dapat dibuka. Pastikan file masih ada di penyimpanan.',
            })
          }
        />
      </div>
    )
  }

  const videoDuration =
    media && videoDurationState?.location === media.location ? videoDurationState.duration : null

  if (media.type === 'video' && media.location.startsWith('youtube:')) {
    const ytId = media.location.slice('youtube:'.length)
    if (mode === 'preview') {
      return (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black">
          <img
            src={`https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg`}
            alt={slot.name}
            onError={(event) => {
              const img = event.currentTarget
              if (!img.src.endsWith('/hqdefault.jpg')) {
                img.src = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
              }
            }}
            className="h-full w-full object-cover"
          />
          <span className="pointer-events-none absolute right-2 bottom-2 rounded-md bg-[var(--mimbar-text)]/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white">
            YOUTUBE
          </span>
        </div>
      )
    }

    const embedParams = new URLSearchParams({
      enablejsapi: '1',
      rel: '0',
      modestbranding: '1',
      playsinline: '1',
      autoplay: slot.active && !slot.videoPaused ? '1' : '0',
    })
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black">
        <iframe
          ref={ytIframeRef}
          src={`https://www.youtube.com/embed/${ytId}?${embedParams.toString()}`}
          title={slot.name}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          style={mediaTransform}
          className="h-full w-full border-0 transition-transform duration-150"
          onLoad={() => {
            const win = ytIframeRef.current?.contentWindow
            if (!win) return
            win.postMessage(
              JSON.stringify({ event: 'command', func: 'setVolume', args: [slot.volume] }),
              '*',
            )
            if (slot.active && !slot.videoPaused) {
              win.postMessage(
                JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
                '*',
              )
            }
          }}
        />
      </div>
    )
  }

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      onMouseEnter={() => {
        hoveringVideoRef.current = true
        if (mode === 'preview' && videoRef.current?.paused) {
          void videoRef.current.play().catch(() => {})
        }
      }}
      onMouseLeave={() => {
        hoveringVideoRef.current = false
        if (mode === 'preview' && videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause()
        }
      }}
    >
      <video
        ref={videoRef}
        src={media.location}
        loop
        autoPlay={mode === 'output' && slot.active && !slot.videoPaused}
        muted={mode === 'preview'}
        playsInline
        preload="auto"
        style={mediaTransform}
        onClick={() => {
          if (mode !== 'output') return
          if (onToggleVideo) {
            onToggleVideo()
          } else {
            void toggleSlotVideo(slot.id)
          }
        }}
        className={`${
          mode === 'output' ? 'h-full w-full cursor-pointer' : 'max-h-full max-w-full'
        } object-contain transition-transform duration-150`}
        onLoadedData={(event) => {
          const el = event.currentTarget
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setVideoDurationState({ location: media.location, duration: el.duration })
            if (mode === 'output') {
              if (onVideoMetrics) {
                onVideoMetrics(el.currentTime, el.duration)
              } else {
                reportSlotVideoMetrics(slot.id, el.currentTime, el.duration)
              }
            } else if (!useStageStore.getState().videoMetrics[slot.id]?.duration) {
              reportSlotVideoMetrics(slot.id, 0, el.duration)
            }
          }
          if (
            mode === 'preview' &&
            previewPaintedForRef.current !== media.location &&
            Number.isFinite(el.duration) &&
            el.duration > 0.2
          ) {
            el.currentTime = Math.min(1.5, el.duration * 0.2)
          }
        }}
        onTimeUpdate={(event) => {
          if (mode !== 'output') return
          const now = Date.now()
          if (now - lastMetricsReportAtRef.current < 250) return
          lastMetricsReportAtRef.current = now
          const el = event.currentTarget
          if (!Number.isFinite(el.duration) || el.duration <= 0) return
          if (onVideoMetrics) {
            onVideoMetrics(el.currentTime, el.duration)
          } else {
            reportSlotVideoMetrics(slot.id, el.currentTime, el.duration)
          }
        }}
        onSeeked={(event) => {
          const el = event.currentTarget
          if (mode !== 'preview' || previewPaintedForRef.current === media.location) {
            return
          }
          previewPaintedForRef.current = media.location
          if (el.paused) {
            void el
              .play()
              .then(() => {
                window.setTimeout(() => {
                  if (!hoveringVideoRef.current) {
                    el.pause()
                  }
                }, 80)
              })
              .catch(() => {})
          }
        }}
        onError={() =>
          setMediaErrorState({
            location: media.location,
            message: 'Video tidak dapat diputar. Format atau codec mungkin tidak didukung.',
          })
        }
      />
      {mode === 'preview' && (
        <span className="pointer-events-none absolute right-2 bottom-2 rounded-md bg-[var(--mimbar-text)]/75 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white tabular-nums">
          VIDEO{videoDuration !== null ? ` · ${formatDuration(videoDuration)}` : ''}
        </span>
      )}
      {mode === 'output' && slot.videoPaused && (
        <span className="pointer-events-none absolute flex h-12 w-12 items-center justify-center rounded-full bg-[var(--mimbar-text)]/65 text-lg text-white shadow-sm backdrop-blur-xs">
          ▶
        </span>
      )}
    </div>
  )
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}
