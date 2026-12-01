import { useEffect, useRef, useState } from 'react'
import type { SlotDto } from '../../application/dto/stage.dto'
import { useStageStore } from '../store/stage.store'

interface SlotMediaViewportProps {
  slot: SlotDto
  mode: 'preview' | 'output'
}

export function SlotMediaViewport({ slot, mode }: SlotMediaViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [mediaErrorState, setMediaErrorState] = useState<{
    location: string
    message: string
  } | null>(null)
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  })

  const pdfRenderer = useStageStore((state) => state.container.pdfRenderer)
  const mediaPlayer = useStageStore((state) => state.container.mediaPlayer)
  const setSlotPdfTotalPages = useStageStore((state) => state.setSlotPdfTotalPages)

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
          setSlotPdfTotalPages(slot.id, totalPages)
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
    if (slot.active) {
      void mediaPlayer.play(slot.id).catch(() => {
        // Autoplay bisa tertunda jika belum ada interaksi
      })
    } else {
      mediaPlayer.pause(slot.id)
    }

    return () => {
      mediaPlayer.registerVideoElement(slot.id, null)
    }
  }, [media?.location, media?.type, mediaPlayer, mode, slot.active, slot.id])

  if (!media) {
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
        ref={containerRef}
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
    return (
      <div
        className={`flex h-full w-full items-center justify-center ${
          isScrollable ? 'overflow-auto' : 'overflow-hidden'
        }`}
      >
        <img
          src={media.location}
          alt={slot.name}
          style={mediaTransform}
          className="max-h-full max-w-full object-contain transition-transform duration-150"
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

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <video
        ref={videoRef}
        src={media.location}
        loop
        muted={mode === 'preview'}
        playsInline
        preload="metadata"
        style={mediaTransform}
        className="max-h-full max-w-full object-contain transition-transform duration-150"
        onError={() =>
          setMediaErrorState({
            location: media.location,
            message: 'Video tidak dapat diputar. Format atau codec mungkin tidak didukung.',
          })
        }
      />
    </div>
  )
}
