import { MAX_SLOTS } from '../../../domain/entities/stage'
import { useStageStore } from '../../store/stage.store'
import { SlotCard } from '../slot-card/SlotCard'

export function StageBoard() {
  const slots = useStageStore((state) => state.dto.slots)
  const selectedSlotId = useStageStore((state) => state.dto.selectedSlotId)
  const addSlot = useStageStore((state) => state.addSlot)

  const canAdd = slots.length < MAX_SLOTS
  const canRemove = slots.length > 1

  return (
    <section aria-label="Papan kontrol slot" className="flex-1 overflow-y-auto p-6">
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

