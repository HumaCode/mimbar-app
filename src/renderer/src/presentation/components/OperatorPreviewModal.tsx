import { useEffect, useRef, useState } from 'react'
import type { SlotDto } from '../../application/dto/stage.dto'
import { SlotMediaViewport } from './SlotMediaViewport'
import { useStageStore } from '../store/stage.store'

interface OperatorPreviewModalProps {
  slot: SlotDto
  onClose: () => void
}

interface PdfCanvasPanelProps {
  location: string
  page: number
  rotation: SlotDto['rotation']
  prefetch?: boolean
  className?: string
}

function PdfCanvasPanel({
  location,
  page,
  rotation,
  prefetch = true,
  className = '',
}: PdfCanvasPanelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const pdfRenderer = useStageStore((state) => state.container.pdfRenderer)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const updateSize = () => {
      const rect = el.getBoundingClientRect()
      setSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) })
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!canvasRef.current || size.width <= 0 || size.height <= 0) return
    let cancelled = false
    void pdfRenderer
      .renderPage({
        location,
        page,
        canvas: canvasRef.current,
        maxWidth: size.width,
        maxHeight: size.height,
        zoom: 1,
        rotation,
        fitMode: 'page',
        prefetch,
      })
      .catch(() => {
        if (!cancelled) {
          // Abaikan error sementara saat berpindah halaman cepat
        }
      })
    return () => {
      cancelled = true
    }
  }, [location, page, pdfRenderer, prefetch, rotation, size.height, size.width])

  return (
    <div
      ref={containerRef}
      className={`flex h-full w-full items-center justify-center overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="shrink-0 rounded shadow-xs" />
    </div>
  )
}

export function OperatorPreviewModal({ slot, onClose }: OperatorPreviewModalProps) {
  const media = slot.media
  const totalPages = media?.totalPages ?? 1
  const [previewPage, setPreviewPage] = useState(slot.page)
  const changePdfPage = useStageStore((state) => state.changePdfPage)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (media?.type === 'pdf') {
        if (event.key === 'ArrowRight' || event.key === 'PageDown') {
          event.preventDefault()
          setPreviewPage((prev) => Math.min(totalPages, prev + 1))
        } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
          event.preventDefault()
          setPreviewPage((prev) => Math.max(1, prev - 1))
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [media?.type, onClose, totalPages])

  if (!media) return null

  const nextPage1 = previewPage + 1 <= totalPages ? previewPage + 1 : null
  const nextPage2 = previewPage + 2 <= totalPages ? previewPage + 2 : null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau operator ${slot.name}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col bg-black/80 p-4 backdrop-blur-xs sm:p-6"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] shadow-2xl"
      >
        {/* Header pratinjau operator */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="rounded-full bg-[var(--mimbar-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--mimbar-accent)]">
              Pratinjau Operator (Proyektor Tidak Berubah)
            </span>
            <h2 className="truncate text-sm font-semibold text-[var(--mimbar-text)]">
              {slot.name} · {media.fileName}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {media.type === 'pdf' && previewPage !== slot.page && (
              <button
                type="button"
                onClick={() => changePdfPage(slot.id, previewPage)}
                className="rounded-lg bg-[var(--mimbar-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
              >
                Kirim Hal. {previewPage} ke Slot
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]"
            >
              Tutup (Esc)
            </button>
          </div>
        </header>

        {/* Konten utama */}
        {media.type === 'pdf' ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
            {/* Kiri: Screen utama halaman aktif */}
            <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]">
              <div className="flex items-center justify-between border-b border-[var(--mimbar-border)] px-4 py-2 text-xs">
                <span className="font-semibold text-[var(--mimbar-text)]">
                  Tampilan Utama · Halaman {previewPage} / {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={previewPage <= 1}
                    onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2.5 py-1 font-medium text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)] disabled:opacity-40"
                  >
                    ‹ Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={previewPage >= totalPages}
                    onClick={() => setPreviewPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2.5 py-1 font-medium text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)] disabled:opacity-40"
                  >
                    Berikutnya ›
                  </button>
                </div>
              </div>
              <div className="min-h-0 flex-1 p-3">
                <PdfCanvasPanel
                  location={media.location}
                  page={previewPage}
                  rotation={slot.rotation}
                />
              </div>
            </div>

            {/* Kanan: 2 pratinjau halaman berikutnya */}
            <aside className="flex min-h-0 flex-col gap-3">
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]">
                <div className="flex items-center justify-between border-b border-[var(--mimbar-border)] px-3.5 py-2 text-xs">
                  <span className="font-semibold text-[var(--mimbar-text)]">
                    Halaman Berikutnya {nextPage1 ? `(${nextPage1})` : ''}
                  </span>
                  {nextPage1 && (
                    <button
                      type="button"
                      onClick={() => setPreviewPage(nextPage1)}
                      className="text-[11px] font-medium text-[var(--mimbar-accent)] hover:underline"
                    >
                      Buka →
                    </button>
                  )}
                </div>
                <div
                  onClick={() => nextPage1 && setPreviewPage(nextPage1)}
                  className={`min-h-0 flex-1 p-2.5 ${nextPage1 ? 'cursor-pointer hover:bg-[var(--mimbar-surface)]/60' : ''}`}
                >
                  {nextPage1 ? (
                    <PdfCanvasPanel
                      location={media.location}
                      page={nextPage1}
                      rotation={slot.rotation}
                      prefetch={false}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[var(--mimbar-text-muted)]">
                      Akhir dokumen
                    </div>
                  )}
                </div>
              </div>

              <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]">
                <div className="flex items-center justify-between border-b border-[var(--mimbar-border)] px-3.5 py-2 text-xs">
                  <span className="font-semibold text-[var(--mimbar-text)]">
                    2 Halaman Berikutnya {nextPage2 ? `(${nextPage2})` : ''}
                  </span>
                  {nextPage2 && (
                    <button
                      type="button"
                      onClick={() => setPreviewPage(nextPage2)}
                      className="text-[11px] font-medium text-[var(--mimbar-accent)] hover:underline"
                    >
                      Buka →
                    </button>
                  )}
                </div>
                <div
                  onClick={() => nextPage2 && setPreviewPage(nextPage2)}
                  className={`min-h-0 flex-1 p-2.5 ${nextPage2 ? 'cursor-pointer hover:bg-[var(--mimbar-surface)]/60' : ''}`}
                >
                  {nextPage2 ? (
                    <PdfCanvasPanel
                      location={media.location}
                      page={nextPage2}
                      rotation={slot.rotation}
                      prefetch={false}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[var(--mimbar-text-muted)]">
                      Tidak ada halaman lagi
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        ) : (
          <div className="min-h-0 flex-1 p-4">
            <div className="h-full w-full overflow-hidden rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]">
              <SlotMediaViewport slot={slot} mode="preview" />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
