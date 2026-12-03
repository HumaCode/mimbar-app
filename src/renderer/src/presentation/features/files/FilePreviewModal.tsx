import type { DownloadedFileItemPayload } from '@shared/ipc-contract'
import { useEffect, useRef, useState } from 'react'
import { useStageStore } from '../../store/stage.store'
import { formatCleanFileName } from './files-ui'

export function FilePreviewModal({
  file,
  onClose,
}: {
  file: DownloadedFileItemPayload
  onClose: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [pdfPage, setPdfPage] = useState(1)
  const [pdfTotalPages, setPdfTotalPages] = useState(1)
  const pdfRenderer = useStageStore((state) => state.container.pdfRenderer)

  useEffect(() => {
    if (file.mediaType !== 'pdf' || !canvasRef.current) return
    let cancelled = false
    void pdfRenderer
      .renderPage({
        location: file.location,
        page: pdfPage,
        canvas: canvasRef.current,
        maxWidth: 720,
        maxHeight: 440,
      })
      .then(({ totalPages }) => {
        if (!cancelled) setPdfTotalPages(totalPages)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [file.location, file.mediaType, pdfPage, pdfRenderer])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${formatCleanFileName(file.fileName)}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-6 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--mimbar-border)] px-5 py-3.5">
          <p className="truncate text-sm font-semibold text-[var(--mimbar-text)]">
            {formatCleanFileName(file.fileName)}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3 py-1 text-xs font-medium text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]"
          >
            Tutup
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center overflow-auto bg-[var(--mimbar-bg)] p-5">
          {file.mediaType === 'video' && (
            <video
              src={file.location}
              controls
              autoPlay
              className="max-h-[65vh] w-full rounded-xl"
            />
          )}
          {file.mediaType === 'audio' && (
            <div className="flex w-full max-w-md flex-col items-center gap-4 py-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#181816] shadow-md">
                <div className="h-7 w-7 rounded-full bg-[var(--mimbar-accent)]" />
              </div>
              <audio src={file.location} controls autoPlay className="w-full" />
            </div>
          )}
          {file.mediaType === 'image' && (
            <img
              src={file.location}
              alt={file.fileName}
              className="max-h-[65vh] max-w-full rounded-xl object-contain"
            />
          )}
          {file.mediaType === 'pdf' && (
            <div className="flex flex-col items-center gap-3">
              <canvas ref={canvasRef} className="max-h-[58vh] rounded-lg shadow-xs" />
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  disabled={pdfPage <= 1}
                  onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2.5 py-1 disabled:opacity-40"
                >
                  ‹ Sebelumnya
                </button>
                <span className="tabular-nums text-[var(--mimbar-text-muted)]">
                  Halaman {pdfPage} / {pdfTotalPages}
                </span>
                <button
                  type="button"
                  disabled={pdfPage >= pdfTotalPages}
                  onClick={() => setPdfPage((p) => Math.min(pdfTotalPages, p + 1))}
                  className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2.5 py-1 disabled:opacity-40"
                >
                  Berikutnya ›
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
