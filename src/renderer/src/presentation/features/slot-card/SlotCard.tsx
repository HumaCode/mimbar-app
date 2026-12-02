import { useState } from 'react'
import type { SlotDto } from '../../../application/dto/stage.dto'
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

  const selectSlot = useStageStore((state) => state.selectSlot)
  const setSpotlightSlot = useStageStore((state) => state.setSpotlightSlot)
  const layoutMode = useStageStore((state) => state.dto.layoutMode)
  const spotlightSlotId = useStageStore((state) => state.dto.spotlightSlotId)
  const slots = useStageStore((state) => state.dto.slots)
  const renameSlot = useStageStore((state) => state.renameSlot)
  const toggleSlot = useStageStore((state) => state.toggleSlot)
  const setSlotVolume = useStageStore((state) => state.setSlotVolume)
  const assignMedia = useStageStore((state) => state.assignMedia)
  const removeSlot = useStageStore((state) => state.removeSlot)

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
      className={`flex flex-col rounded-2xl border bg-[var(--mimbar-card)] p-4 transition-colors ${
        slot.active
          ? 'border-[var(--mimbar-accent)] ring-2 ring-[var(--mimbar-accent-soft)]'
          : selected
            ? 'border-[var(--mimbar-text-muted)]'
            : 'border-[var(--mimbar-border)]'
      }`}
    >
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

      {/* Pratinjau materi */}
      <div className="mt-3 h-40 w-full overflow-hidden rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)]">
        <SlotMediaViewport slot={slot} mode="preview" />
      </div>

      {/* Info file & toolbar kontrol viewer (zoom, putar, fit, halaman PDF) */}
      <div className="mt-2.5 text-xs text-[var(--mimbar-text-muted)]">
        <p className="truncate" title={slot.media?.fileName}>
          {slot.media ? slot.media.fileName : 'Belum ada file'}
        </p>
        {slot.media && (
          <div className="mt-2">
            <SlotViewerToolbar slot={slot} />
          </div>
        )}
      </div>

      {/* Slider volume slot */}
      <div className="mt-3 flex items-center gap-3" onClick={(event) => event.stopPropagation()}>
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

      {/* Tombol pilih file & hapus */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            void assignMedia(slot.id)
          }}
          className="flex-1 rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3 py-1.5 text-xs font-medium text-[var(--mimbar-text)] transition-colors hover:bg-[var(--mimbar-border)]"
        >
          {slot.media ? 'Ganti file' : 'Pilih file'}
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
    </article>
  )
}
