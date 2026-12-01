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

  // Pantau ukuran kontainer agar render PDF tajam di preview maupun output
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

  // Render halaman PDF via PdfRenderer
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
    slot.id,
    slot.page,
  ])

  // Daftarkan elemen video ke HtmlMediaPlayer pada mode output
  useEffect(() => {
    if (mode !== 'output' || media?.type !== 'video') return
    const videoEl = videoRef.current
    if (!videoEl) return

    mediaPlayer.registerVideoElement(slot.id, videoEl)
    if (slot.active) {
      void mediaPlayer.play(slot.id).catch(() => {
        // Autoplay bisa tertunda jika belum ada interaksi; tombol output sudah memicu interaksi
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

  if (media.type === 'pdf') {
    return (
      <div
        ref={containerRef}
        className="flex h-full w-full items-center justify-center overflow-hidden"
      >
        <canvas ref={canvasRef} className="max-h-full max-w-full rounded shadow-xs" />
      </div>
    )
  }

  if (media.type === 'image') {
    return (
      <div className="flex h-full w-full items-center justify-center overflow-hidden">
        <img
          src={media.location}
          alt={slot.name}
          className="max-h-full max-w-full object-contain"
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
        className="max-h-full max-w-full object-contain"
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
