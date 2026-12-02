import type { DownloadedFileItemPayload, DownloadedFolderPayload } from '@shared/ipc-contract'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useStageStore } from '../../store/stage.store'

type FileCategoryFilter = 'all' | 'materi' | 'video' | 'audio'

export function FilesView() {
  const [folders, setFolders] = useState<DownloadedFolderPayload[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<FileCategoryFilter>('all')
  const [previewFile, setPreviewFile] = useState<DownloadedFileItemPayload | null>(null)
  const [statusNote, setStatusNote] = useState<string | null>(null)

  const refreshFolders = useCallback(async () => {
    if (typeof window === 'undefined' || !window.mimbarApi) return
    setLoading(true)
    try {
      const data = await window.mimbarApi.listDownloadedFolders()
      setFolders(data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.mimbarApi) return
    let cancelled = false
    void window.mimbarApi
      .listDownloadedFolders()
      .then((data) => {
        if (!cancelled) {
          setFolders(data)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const selectedFolder = folders.find((f) => f.id === selectedFolderId) ?? null

  const handleExport = async (file: DownloadedFileItemPayload) => {
    if (!window.mimbarApi) return
    const saved = await window.mimbarApi.exportDownloadedFile(file.location)
    if (saved) {
      setStatusNote(`File "${formatCleanName(file.fileName)}" berhasil disimpan.`)
    }
  }

  const handleDelete = async (file: DownloadedFileItemPayload) => {
    if (!window.mimbarApi) return
    try {
      await window.mimbarApi.deleteDownloadedFile(file.location)
      setStatusNote(`File "${formatCleanName(file.fileName)}" dihapus dari folder unduhan.`)
      if (previewFile?.id === file.id) {
        setPreviewFile(null)
      }
      await refreshFolders()
    } catch (error) {
      setStatusNote(error instanceof Error ? error.message : 'Gagal menghapus file.')
    }
  }

  const filteredFiles = selectedFolder
    ? selectedFolder.files.filter((file) =>
        categoryFilter === 'all' ? true : file.category === categoryFilter,
      )
    : []

  return (
    <section aria-label="Manajemen file unduhan" className="flex-1 overflow-y-auto p-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        {/* Hero Header */}
        <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <ArchiveHeroIllustration />
              <div>
                <span className="inline-flex rounded-full bg-[var(--mimbar-accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--mimbar-accent)]">
                  Manajemen File Unduhan
                </span>
                <h3 className="mt-1.5 text-base font-bold text-[var(--mimbar-text)]">
                  Folder Preset &amp; File Offline
                </h3>
                <p className="mt-0.5 text-xs text-[var(--mimbar-text-muted)]">
                  Kelola materi PDF, gambar, video, dan musik yang diunduh berdasarkan folder
                  preset.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void refreshFolders()}
              className="rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3.5 py-2 text-xs font-medium text-[var(--mimbar-text)] transition-colors hover:bg-[var(--mimbar-border)] disabled:opacity-50"
            >
              {loading ? 'Memuat...' : 'Muat ulang'}
            </button>
          </div>
        </div>

        {statusNote && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-accent-soft)] px-4 py-2.5 text-xs text-[var(--mimbar-text)]"
          >
            <span>{statusNote}</span>
            <button
              type="button"
              onClick={() => setStatusNote(null)}
              className="rounded px-2 py-0.5 font-medium hover:bg-[var(--mimbar-card)]"
            >
              Tutup
            </button>
          </div>
        )}

        {!selectedFolder ? (
          /* Tampilan Daftar Folder */
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {folders.map((folder) => {
              const materiCount = folder.files.filter((f) => f.category === 'materi').length
              const videoCount = folder.files.filter((f) => f.category === 'video').length
              const audioCount = folder.files.filter((f) => f.category === 'audio').length
              const totalBytes = folder.files.reduce((acc, f) => acc + f.sizeBytes, 0)

              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    setSelectedFolderId(folder.id)
                    setCategoryFilter('all')
                  }}
                  className="group flex flex-col items-start rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-4 text-left transition-all hover:border-[var(--mimbar-accent)] hover:shadow-xs"
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <FolderIllustration isAll={folder.kind === 'all'} />
                    <span className="rounded-full bg-[var(--mimbar-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--mimbar-text-muted)]">
                      {folder.files.length} file
                    </span>
                  </div>

                  <h4 className="mt-3 w-full truncate text-sm font-bold text-[var(--mimbar-text)] group-hover:text-[var(--mimbar-accent)]">
                    {folder.name}
                  </h4>
                  <p className="mt-1 text-[11px] text-[var(--mimbar-text-muted)]">
                    {materiCount} materi · {videoCount} video · {audioCount} musik
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-[var(--mimbar-text-muted)] tabular-nums">
                    Total: {formatBytes(totalBytes)}
                  </p>
                </button>
              )
            })}
          </div>
        ) : (
          /* Tampilan Isi Folder */
          <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--mimbar-border)] pb-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedFolderId(null)}
                  className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2.5 py-1 text-xs font-medium text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]"
                >
                  ← Semua Folder
                </button>
                <span className="text-sm font-bold text-[var(--mimbar-text)]">
                  📁 {selectedFolder.name}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'materi', label: 'Materi (PDF/Gambar)' },
                    { id: 'video', label: 'Video' },
                    { id: 'audio', label: 'Musik' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      categoryFilter === tab.id
                        ? 'bg-[var(--mimbar-accent)] text-white'
                        : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-border)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredFiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <p className="text-xs font-medium text-[var(--mimbar-text)]">
                  Belum ada file pada kategori ini
                </p>
                <p className="mt-1 text-[11px] text-[var(--mimbar-text-muted)]">
                  File yang diunduh atau tersimpan pada preset ini akan muncul di sini.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <FileTypeBadge mediaType={file.mediaType} />
                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate text-xs font-semibold text-[var(--mimbar-text)]"
                          title={file.fileName}
                        >
                          {formatCleanName(file.fileName)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--mimbar-text-muted)] tabular-nums">
                          {file.mediaType.toUpperCase()} · {formatBytes(file.sizeBytes)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewFile(file)}
                        className="rounded-lg bg-[var(--mimbar-accent)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        title="Simpan salinan file ke folder lain"
                        onClick={() => void handleExport(file)}
                        className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--mimbar-text)] hover:bg-[var(--mimbar-surface)]"
                      >
                        Download
                      </button>
                      <button
                        type="button"
                        title="Hapus file dari penyimpanan unduhan"
                        onClick={() => void handleDelete(file)}
                        className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-surface)] hover:text-[var(--mimbar-text)]"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {previewFile && <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />}
    </section>
  )
}

function FilePreviewModal({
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
      aria-label={`Preview ${formatCleanName(file.fileName)}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-6 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--mimbar-border)] px-5 py-3.5">
          <p className="truncate text-sm font-semibold text-[var(--mimbar-text)]">
            {formatCleanName(file.fileName)}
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

function ArchiveHeroIllustration() {
  return (
    <svg viewBox="0 0 84 64" className="h-14 w-20 shrink-0" aria-hidden="true">
      <rect x="6" y="14" width="72" height="44" rx="8" fill="var(--mimbar-surface)" />
      <path
        d="M 6 20 Q 6 12 14 12 L 32 12 L 38 18 L 70 18 Q 78 18 78 26 L 78 50 Q 78 58 70 58 L 14 58 Q 6 58 6 50 Z"
        fill="var(--mimbar-accent-soft)"
        stroke="var(--mimbar-accent)"
        strokeWidth="1.5"
      />
      <rect x="20" y="28" width="20" height="20" rx="4" fill="var(--mimbar-card)" />
      <rect x="44" y="28" width="20" height="8" rx="3" fill="var(--mimbar-accent)" opacity="0.85" />
      <rect x="44" y="40" width="14" height="8" rx="3" fill="var(--mimbar-border)" />
    </svg>
  )
}

function FolderIllustration({ isAll }: { isAll: boolean }) {
  return (
    <svg viewBox="0 0 56 44" className="h-10 w-12 shrink-0" aria-hidden="true">
      <path
        d="M 4 10 Q 4 5 9 5 L 22 5 L 26 10 L 47 10 Q 52 10 52 15 L 52 35 Q 52 40 47 40 L 9 40 Q 4 40 4 35 Z"
        fill={isAll ? 'var(--mimbar-surface)' : 'var(--mimbar-accent-soft)'}
        stroke={isAll ? 'var(--mimbar-border)' : 'var(--mimbar-accent)'}
        strokeWidth="1.8"
      />
      <rect x="12" y="18" width="32" height="14" rx="3" fill="var(--mimbar-card)" opacity="0.9" />
    </svg>
  )
}

function FileTypeBadge({ mediaType }: { mediaType: 'pdf' | 'image' | 'video' | 'audio' }) {
  const label =
    mediaType === 'pdf'
      ? 'PDF'
      : mediaType === 'image'
        ? 'IMG'
        : mediaType === 'video'
          ? 'VID'
          : 'MP3'
  const isAccent = mediaType === 'video' || mediaType === 'audio'
  return (
    <span
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold tracking-wide ${
        isAccent
          ? 'bg-[var(--mimbar-accent-soft)] text-[var(--mimbar-accent)]'
          : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text)]'
      }`}
    >
      {label}
    </span>
  )
}

function formatCleanName(name: string): string {
  return name.replace(/\s+\[(?:hd-|gdrive|youtube|tiktok|instagram)[^\]]*\]/gi, '')
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / 1024 ** idx
  return `${value >= 10 || idx === 0 ? Math.round(value) : value.toFixed(1)} ${units[idx]}`
}
