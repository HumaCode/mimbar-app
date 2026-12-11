import { MAX_SLOTS } from '../../../domain/entities/stage'
import type { LayoutMode } from '../../../domain/services/layout-calculator'
import { useStageStore } from '../../store/stage.store'
import { RundownBar } from '../rundown/Rundown'
import { ShowControlsPanel } from '../show-controls/ShowControlsPanel'
import { SlotCard } from '../slot-card/SlotCard'

const LAYOUT_OPTIONS: Array<{ value: LayoutMode; label: string }> = [
  { value: 'single', label: 'Layar Tunggal' },
  { value: 'columns', label: 'Kolom Sejajar' },
  { value: 'grid', label: 'Grid' },
  { value: 'spotlight', label: 'Sorot Utama' },
]

export function StageBoard({ onEditRundown }: { onEditRundown?: () => void } = {}) {
  const slots = useStageStore((state) => state.dto.slots)
  const selectedSlotId = useStageStore((state) => state.dto.selectedSlotId)
  const layoutMode = useStageStore((state) => state.dto.layoutMode)
  const setLayoutMode = useStageStore((state) => state.setLayoutMode)
  const addSlot = useStageStore((state) => state.addSlot)

  const canAdd = slots.length < MAX_SLOTS
  const canRemove = slots.length > 1

  return (
    <section aria-label="Papan kontrol slot" className="flex-1 overflow-y-auto p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--mimbar-text-muted)]">
          Pilih dan atur materi per slot. Klik kartu untuk memilih slot target pintasan.
        </p>

        <div
          role="group"
          aria-label="Tata letak layar output"
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] p-1"
        >
          {LAYOUT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setLayoutMode(option.value)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                layoutMode === option.value
                  ? 'bg-[var(--mimbar-card)] text-[var(--mimbar-text)] shadow-xs'
                  : 'text-[var(--mimbar-text-muted)] hover:text-[var(--mimbar-text)]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <RundownBar onEdit={onEditRundown} />

      <ShowControlsPanel />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {slots.map((slot, index) => (
          <SlotCard
            key={slot.id}
            slot={slot}
            index={index}
            selected={slot.id === selectedSlotId}
            canRemove={canRemove}
          />
        ))}

        {canAdd && (
          <button
            type="button"
            onClick={addSlot}
            className="flex min-h-72 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-6 text-[var(--mimbar-text-muted)] transition-colors hover:border-[var(--mimbar-accent)] hover:bg-[var(--mimbar-card)] hover:text-[var(--mimbar-text)]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--mimbar-surface)] text-2xl font-light text-[var(--mimbar-accent)]">
              +
            </span>
            <span className="mt-3 text-sm font-medium">Tambah slot</span>
            <span className="mt-1 text-xs text-[var(--mimbar-text-muted)]">
              {slots.length} dari {MAX_SLOTS} slot terpasang
            </span>
          </button>
        )}
      </div>
    </section>
  )
}
