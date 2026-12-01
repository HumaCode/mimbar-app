import { useState } from 'react'
import { SlotMediaViewport } from '../../components/SlotMediaViewport'
import { useStageStore } from '../../store/stage.store'

export function OutputView() {
  const [bottomHudOpen, setBottomHudOpen] = useState(false)
  const dto = useStageStore((state) => state.dto)
  const targetDisplayId = useStageStore((state) => state.targetDisplayId)
  const toggleSlot = useStageStore((state) => state.toggleSlot)
  const stepPdfPage = useStageStore((state) => state.stepPdfPage)
  const toggleAudioPlayback = useStageStore((state) => state.toggleAudioPlayback)
  const closeOutput = useStageStore((state) => state.closeOutput)

  if (!dto.outputOpen || targetDisplayId !== null) {
    return null
  }

  const activeSlots = dto.slots.filter((slot) => slot.active)
  const cellMap = new Map(dto.layout.cells.map((cell) => [cell.slotId, cell]))
  const hasTrack = Boolean(dto.audioChannel.track)
  const showBottomHud = bottomHudOpen || activeSlots.length === 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Layar output MIMBAR"
      className="fixed inset-0 z-50 flex flex-col bg-[var(--mimbar-output-bg)] text-[var(--mimbar-text)]"
    >
      {/* Area grid materi */}
      {activeSlots.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-base font-medium text-[var(--mimbar-text)]">
            Belum ada slot yang tayang
          </p>
          <p className="mt-1.5 text-sm text-[var(--mimbar-text-muted)]">
            Tekan angka 1–{dto.slots.length} pada keyboard atau arahkan kursor ke bawah untuk
            memilih slot.
          </p>
        </div>
      ) : (
        <div
          className="grid flex-1 gap-2 p-2"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, dto.layout.columns)}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${Math.max(1, dto.layout.rows)}, minmax(0, 1fr))`,
          }}
        >
          {activeSlots.map((slot) => {
            const cell = cellMap.get(slot.id)
            return (
              <div
                key={slot.id}
                style={
                  cell
                    ? {
                        gridColumn: `${cell.columnStart} / span ${cell.columnSpan}`,
                        gridRow: `${cell.rowStart} / span ${cell.rowSpan}`,
                      }
                    : undefined
                }
                className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-lg bg-[var(--mimbar-card)] p-2 shadow-xs"
              >
                <SlotMediaViewport slot={slot} mode="output" />

                {/* Zona hover pojok kiri atas untuk label slot & navigasi PDF */}
                <div className="group/corner absolute top-0 left-0 z-10 p-3">
                  <div className="flex items-center gap-2 rounded-full border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]/95 px-3 py-1 text-xs font-medium text-[var(--mimbar-text)] opacity-0 shadow-xs backdrop-blur-xs transition-opacity duration-200 group-hover/corner:opacity-100">
                    <span>{slot.name}</span>
                    {slot.media?.type === 'pdf' && (
                      <div className="ml-1 flex items-center gap-1 border-l border-[var(--mimbar-border)] pl-2">
                        <button
                          type="button"
                          aria-label={`Halaman sebelumnya ${slot.name}`}
                          disabled={slot.page <= 1}
                          onClick={() => stepPdfPage(slot.id, -1)}
                          className="rounded px-1.5 py-0.5 hover:bg-[var(--mimbar-surface)] disabled:opacity-40"
                        >
                          ‹
                        </button>
                        <span className="tabular-nums">
                          {slot.media.totalPages
                            ? `${slot.page}/${slot.media.totalPages}`
                            : `Hal ${slot.page}`}
                        </span>
                        <button
                          type="button"
                          aria-label={`Halaman berikutnya ${slot.name}`}
                          disabled={
                            slot.media.totalPages !== undefined &&
                            slot.page >= slot.media.totalPages
                          }
                          onClick={() => stepPdfPage(slot.id, 1)}
                          className="rounded px-1.5 py-0.5 hover:bg-[var(--mimbar-surface)] disabled:opacity-40"
                        >
                          ›
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Zona hover bawah: tersembunyi secara default, muncul interaktif saat diarahkan kursor */}
      <div
        onMouseEnter={() => setBottomHudOpen(true)}
        onMouseLeave={() => setBottomHudOpen(false)}
        className="fixed inset-x-0 bottom-0 z-50 flex min-h-12 items-end justify-center px-4 pb-5"
      >
        <div
          className={`flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]/95 px-4 py-2.5 shadow-md backdrop-blur-sm transition-all duration-200 ${
            showBottomHud
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-3 opacity-0'
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {dto.slots.map((slot, index) => (
              <button
                key={slot.id}
                type="button"
                onClick={() => void toggleSlot(slot.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  slot.active
                    ? 'bg-[var(--mimbar-accent)] text-white'
                    : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]'
                }`}
              >
                {index + 1}. {slot.name}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-[var(--mimbar-border)]" />

          <button
            type="button"
            disabled={!hasTrack}
            onClick={() => void toggleAudioPlayback()}
            className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3 py-1.5 text-xs font-medium text-[var(--mimbar-text)] disabled:opacity-40"
          >
            {dto.audioChannel.playing ? 'Jeda Musik (N)' : 'Putar Musik (N)'}
          </button>

          <button
            type="button"
            onClick={() => void closeOutput()}
            className="rounded-lg bg-[var(--mimbar-text)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
          >
            Tutup output (Esc)
          </button>
        </div>
      </div>
    </div>
  )
}
