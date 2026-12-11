import { useState } from 'react'
import type { SlotDto } from '../../../application/dto/stage.dto'
import { OperatorPreviewModal } from '../../components/OperatorPreviewModal'
import { SlotMediaViewport } from '../../components/SlotMediaViewport'
import { SlotViewerToolbar } from '../../components/SlotViewerToolbar'
import { useStageStore } from '../../store/stage.store'

interface SlotCardProps {
  slot: SlotDto
  index: number
  selected: boolean
  canRemove: boolean
}

export function SlotCard({ slot, index, selected, canRemove }: SlotCardProps) {
  const [editingName, setEditingName] = useState(false)
  const [draftName, setDraftName] = useState(slot.name)
  const [linkFormOpen, setLinkFormOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkError, setLinkError] = useState<string | null>(null)
  const [operatorPreviewOpen, setOperatorPreviewOpen] = useState(false)

  const selectSlot = useStageStore((state) => state.selectSlot)
  const setSpotlightSlot = useStageStore((state) => state.setSpotlightSlot)
  const layoutMode = useStageStore((state) => state.dto.layoutMode)
  const spotlightSlotId = useStageStore((state) => state.dto.spotlightSlotId)
  const slots = useStageStore((state) => state.dto.slots)
  const renameSlot = useStageStore((state) => state.renameSlot)
  const toggleSlot = useStageStore((state) => state.toggleSlot)
  const setSlotVolume = useStageStore((state) => state.setSlotVolume)
  const assignMedia = useStageStore((state) => state.assignMedia)
  const assignMediaFromLink = useStageStore((state) => state.assignMediaFromLink)
  const assignDroppedMedia = useStageStore((state) => state.assignDroppedMedia)
  const clearSlotMedia = useStageStore((state) => state.clearSlotMedia)
  const [dragDepth, setDragDepth] = useState(0)
  const isFileDrag = (event: React.DragEvent) => event.dataTransfer.types.includes('Files')
  const slotLinkTask = useStageStore((state) => state.slotLinkTasks[slot.id])
  const removeSlot = useStageStore((state) => state.removeSlot)

  const handleSubmitLink = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = linkUrl.trim()
    if (!trimmed || slotLinkTask) return
    setLinkError(null)
    const ok = await assignMediaFromLink(slot.id, trimmed)
    if (ok) {
      setLinkUrl('')
      setLinkFormOpen(false)
    } else {
      setLinkError(useStageStore.getState().errorMessage ?? 'Gagal mengambil materi dari link.')
    }
  }

  const startEditing = () => {
    setDraftName(slot.name)
    setEditingName(true)
  }

  const commitName = () => {
    setEditingName(false)
    const trimmed = draftName.trim()
    if (!trimmed) {
      setDraftName(slot.name)
      return
    }
    if (trimmed !== slot.name) {
      renameSlot(slot.id, trimmed)
    }
  }

  return (
    <article
      onClick={() => selectSlot(slot.id)}
      onDragEnter={(event) => {
        if (!isFileDrag(event)) return
        event.preventDefault()
        setDragDepth((depth) => depth + 1)
      }}
      onDragOver={(event) => {
        if (!isFileDrag(event)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = slotLinkTask ? 'none' : 'copy'
      }}
      onDragLeave={(event) => {
        if (!isFileDrag(event)) return
        setDragDepth((depth) => Math.max(0, depth - 1))
      }}
      onDrop={(event) => {
        if (!isFileDrag(event)) return
        event.preventDefault()
        setDragDepth(0)
        const file = event.dataTransfer.files[0]
        if (!file || slotLinkTask) return
        selectSlot(slot.id)
        void assignDroppedMedia(slot.id, file)
      }}
      className={`relative flex flex-col rounded-2xl border bg-[var(--mimbar-card)] p-4 transition-colors ${
        slot.active
          ? 'border-[var(--mimbar-accent)] ring-2 ring-[var(--mimbar-accent-soft)]'
          : selected
            ? 'border-[var(--mimbar-text-muted)]'
            : 'border-[var(--mimbar-border)]'
      }`}
    >
      {dragDepth > 0 && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[var(--mimbar-accent)] bg-[var(--mimbar-accent-soft)]/90 text-center">
          <span className="text-2xl text-[var(--mimbar-accent)]">⤓</span>
          <span className="text-sm font-semibold text-[var(--mimbar-text)]">
            Lepas untuk mengisi {slot.name}
          </span>
          <span className="text-[11px] text-[var(--mimbar-text-muted)]">
            PDF, gambar, atau video
          </span>
        </div>
      )}
      {/* Baris atas: nomor pintasan, nama (bisa diedit), dan saklar aktif */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            title={`Pintasan tombol ${index + 1}`}
            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
              selected
                ? 'bg-[var(--mimbar-text)] text-white'
                : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text-muted)]'
            }`}
          >
            {index + 1}
          </span>

          {editingName ? (
            <input
              type="text"
              value={draftName}
              autoFocus
              aria-label="Nama slot"
              onChange={(event) => setDraftName(event.target.value)}
              onBlur={commitName}
              onKeyDown={(event) => {
                if (event.key === 'Enter') commitName()
                if (event.key === 'Escape') {
                  setDraftName(slot.name)
                  setEditingName(false)
                }
              }}
              onClick={(event) => event.stopPropagation()}
              className="w-full rounded-md border border-[var(--mimbar-accent)] bg-[var(--mimbar-bg)] px-2 py-0.5 text-sm font-medium text-[var(--mimbar-text)] outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                startEditing()
              }}
              title="Klik untuk ubah nama slot"
              className="truncate text-left text-sm font-semibold text-[var(--mimbar-text)] hover:underline"
            >
              {slot.name}
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {layoutMode === 'spotlight' && slot.active && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                setSpotlightSlot(slot.id)
              }}
              title="Jadikan sorotan utama pada layout Sorot Utama"
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                (slots.some((s) => s.active && s.id === spotlightSlotId)
                  ? spotlightSlotId
                  : slots.find((s) => s.active)?.id) === slot.id
                  ? 'bg-[var(--mimbar-accent-soft)] text-[var(--mimbar-accent)]'
                  : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-border)] hover:text-[var(--mimbar-text)]'
              }`}
            >
              {(slots.some((s) => s.active && s.id === spotlightSlotId)
                ? spotlightSlotId
                : slots.find((s) => s.active)?.id) === slot.id
                ? '★ Utama'
                : 'Sorot'}
            </button>
          )}

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              selectSlot(slot.id)
            }}
            title="Pilih slot ini untuk kontrol next, zoom, dan pintasan keyboard"
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
              selected
                ? 'bg-[var(--mimbar-text)] text-white'
                : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-border)]'
            }`}
          >
            {selected ? 'Dipilih' : 'Pilih'}
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={slot.active}
            aria-label={`Aktifkan ${slot.name}`}
            onClick={(event) => {
              event.stopPropagation()
              void toggleSlot(slot.id)
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              slot.active
                ? 'bg-[var(--mimbar-accent)] text-white'
                : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-border)]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${slot.active ? 'bg-white' : 'bg-[var(--mimbar-text-muted)]'}`}
            />
            {slot.active ? 'Tayang di layar' : 'Siaga'}
          </button>
        </div>
      </div>

      {slot.media ? (
        <>
          {/* Pratinjau materi + tombol fullscreen operator */}
          <div className="group/preview relative mt-3 min-h-44 max-h-64 w-full flex-1 overflow-hidden rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)]">
            <SlotMediaViewport slot={slot} mode="preview" />
            <button
              type="button"
              title="Pratinjau fullscreen di layar operator (tidak mengubah proyektor)"
              onClick={(event) => {
                event.stopPropagation()
                setOperatorPreviewOpen(true)
              }}
              className="absolute top-2 right-2 z-10 rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]/90 px-2.5 py-1 text-[11px] font-semibold text-[var(--mimbar-text)] opacity-85 shadow-xs backdrop-blur-xs transition-opacity hover:opacity-100 group-hover/preview:opacity-100"
            >
              ⛶ Perbesar
            </button>
          </div>

          {/* Info file & toolbar kontrol viewer (zoom, putar, fit, halaman PDF, video) */}
          <div className="mt-2.5 text-xs text-[var(--mimbar-text-muted)]">
            <p className="truncate" title={slot.media.fileName}>
              {formatDisplayFileName(slot.media.fileName)}
            </p>
            <div className="mt-2">
              <SlotViewerToolbar slot={slot} />
            </div>
          </div>

          {/* Slider volume slot (khusus video) */}
          {slot.media.type === 'video' && (
            <div
              className="mt-3 flex items-center gap-3"
              onClick={(event) => event.stopPropagation()}
            >
              <label
                htmlFor={`volume-${slot.id}`}
                className="w-14 shrink-0 text-xs text-[var(--mimbar-text-muted)]"
              >
                Volume
              </label>
              <input
                id={`volume-${slot.id}`}
                type="range"
                min={0}
                max={100}
                value={slot.volume}
                onChange={(event) => setSlotVolume(slot.id, Number(event.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-[var(--mimbar-accent)]"
              />
              <span className="w-9 text-right text-xs font-medium tabular-nums text-[var(--mimbar-text)]">
                {slot.volume}%
              </span>
            </div>
          )}
        </>
      ) : (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            selectSlot(slot.id)
            void assignMedia(slot.id)
          }}
          className="mt-3 flex min-h-48 flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-5 text-center transition-colors hover:border-[var(--mimbar-accent)] hover:bg-[var(--mimbar-surface)]/70"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--mimbar-surface)] text-lg font-medium text-[var(--mimbar-accent)]">
            +
          </span>
          <span className="mt-2.5 text-xs font-semibold text-[var(--mimbar-text)]">
            Belum ada materi dipilih
          </span>
          <span className="mt-1 text-[11px] text-[var(--mimbar-text-muted)]">
            Klik atau seret file PDF, gambar, atau video ke sini
          </span>
        </button>
      )}

      {/* Form tempel link Google Drive / YouTube / TikTok / Instagram */}
      {linkFormOpen && (
        <div onClick={(event) => event.stopPropagation()} className="mt-3 space-y-1.5">
          <form
            onSubmit={(event) => void handleSubmitLink(event)}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-1.5"
          >
            <input
              type="text"
              inputMode="url"
              value={linkUrl}
              onChange={(event) => {
                setLinkUrl(event.target.value)
                if (linkError) setLinkError(null)
              }}
              placeholder="Link Drive / YouTube / TikTok / IG..."
              autoFocus
              className="min-w-0 flex-1 rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2.5 py-1.5 text-xs text-[var(--mimbar-text)] outline-none focus:border-[var(--mimbar-accent)]"
            />
            <button
              type="submit"
              disabled={!linkUrl.trim() || Boolean(slotLinkTask)}
              className="shrink-0 rounded-lg bg-[var(--mimbar-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45"
            >
              {slotLinkTask
                ? slotLinkTask.stage === 'preparing'
                  ? 'Menyiapkan...'
                  : `${slotLinkTask.percent}%`
                : 'Ambil'}
            </button>
            <button
              type="button"
              title="Tutup"
              aria-label="Batal tambah link"
              onClick={() => {
                setLinkFormOpen(false)
                setLinkUrl('')
                setLinkError(null)
              }}
              className="shrink-0 rounded-lg border border-[var(--mimbar-border)] px-2 py-1.5 text-xs font-medium text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-surface)]"
            >
              ✕
            </button>
          </form>
          {linkError && (
            <p className="rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
              {linkError}
            </p>
          )}
        </div>
      )}

      {/* Tombol pilih/ganti file, ambil dari link & hapus */}
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            void assignMedia(slot.id)
          }}
          className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            slot.media
              ? 'border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]'
              : 'bg-[var(--mimbar-accent)] text-white hover:opacity-90'
          }`}
        >
          {slot.media ? 'Ganti file' : 'Pilih file'}
        </button>

        {slot.media && (
          <button
            type="button"
            disabled={Boolean(slotLinkTask)}
            title="Kosongkan materi slot ini (slot tetap ada)"
            onClick={(event) => {
              event.stopPropagation()
              if (
                slot.active &&
                !window.confirm(
                  `${slot.name} sedang tayang di layar. Kosongkan materinya sekarang?`,
                )
              ) {
                return
              }
              void clearSlotMedia(slot.id)
            }}
            className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-60"
          >
            Kosongkan
          </button>
        )}

        <button
          type="button"
          disabled={Boolean(slotLinkTask)}
          title="Ambil PDF/Gambar/Video dari link Google Drive, YouTube, TikTok, atau IG"
          onClick={(event) => {
            event.stopPropagation()
            setLinkFormOpen((prev) => !prev)
          }}
          className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--mimbar-text)] transition-colors hover:bg-[var(--mimbar-border)] disabled:opacity-60"
        >
          {slotLinkTask
            ? slotLinkTask.stage === 'preparing'
              ? 'Menyiapkan...'
              : `${slotLinkTask.percent}%`
            : '+ Link'}
        </button>

        {canRemove && (
          <button
            type="button"
            aria-label={`Hapus ${slot.name}`}
            onClick={(event) => {
              event.stopPropagation()
              void removeSlot(slot.id)
            }}
            className="rounded-lg border border-[var(--mimbar-border)] px-3 py-1.5 text-xs font-medium text-[var(--mimbar-text-muted)] transition-colors hover:bg-[var(--mimbar-surface)] hover:text-[var(--mimbar-text)]"
          >
            Hapus
          </button>
        )}
      </div>
      {operatorPreviewOpen && slot.media && (
        <OperatorPreviewModal
          key={`${slot.id}-${slot.media.location}`}
          slot={slot}
          onClose={() => setOperatorPreviewOpen(false)}
        />
      )}
    </article>
  )
}

function formatDisplayFileName(fileName: string): string {
  return fileName.replace(/\s+\[(?:hd-|gdrive|youtube|tiktok|instagram)[^\]]*\]/gi, '')
}
