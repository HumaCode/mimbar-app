import { useState } from 'react'
import { SlotMediaViewport } from '../../components/SlotMediaViewport'
import { SlotViewerToolbar } from '../../components/SlotViewerToolbar'
import { useStageStore } from '../../store/stage.store'

export function OutputView() {
  const [bottomHudOpen, setBottomHudOpen] = useState(false)
  const dto = useStageStore((state) => state.dto)
  const targetDisplayId = useStageStore((state) => state.targetDisplayId)
  const toggleSlot = useStageStore((state) => state.toggleSlot)
  const selectSlot = useStageStore((state) => state.selectSlot)
  const setSpotlightSlot = useStageStore((state) => state.setSpotlightSlot)
  const toggleAudioPlayback = useStageStore((state) => state.toggleAudioPlayback)
  const closeOutput = useStageStore((state) => state.closeOutput)

  if (!dto.outputOpen || targetDisplayId !== null) {
    return null
  }

  const activeSlots = dto.slots.filter((slot) => slot.active)
  const focusedActiveSlot =
    activeSlots.find((slot) => slot.id === dto.selectedSlotId) ?? activeSlots[0]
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
        dto.desktopBackgroundUrl ? (
          <div className="flex-1 overflow-hidden">
            <img
              src={dto.desktopBackgroundUrl}
              alt="Latar belakang desktop"
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <p className="text-base font-medium text-[var(--mimbar-text)]">
              Belum ada slot yang tayang
            </p>
            <p className="mt-1.5 text-sm text-[var(--mimbar-text-muted)]">
              Tekan angka 1–{dto.slots.length} pada keyboard atau arahkan kursor ke bawah untuk
              memilih slot.
            </p>
          </div>
        )
      ) : (
        <div
          className={`grid min-h-0 flex-1 ${dto.layoutMode === 'single' ? 'gap-0 p-0' : 'gap-2 p-2'}`}
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, dto.layout.columns)}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${Math.max(1, dto.layout.rows)}, minmax(0, 1fr))`,
          }}
        >
          {activeSlots.map((slot) => {
            const cell = cellMap.get(slot.id)
            const isWallpaperFallback = !slot.media && Boolean(dto.desktopBackgroundUrl)
            return (
              <div
                key={slot.id}
                onClick={() => selectSlot(slot.id)}
                style={
                  cell
                    ? {
                        gridColumn: `${cell.columnStart} / span ${cell.columnSpan}`,
                        gridRow: `${cell.rowStart} / span ${cell.rowSpan}`,
                      }
                    : undefined
                }
                className={`relative flex h-full min-h-0 w-full min-w-0 items-center justify-center overflow-hidden ${
                  isWallpaperFallback || dto.layoutMode === 'single'
                    ? dto.layoutMode === 'single' && !isWallpaperFallback
                      ? 'bg-[var(--mimbar-card)] p-0'
                      : 'p-0'
                    : 'rounded-lg bg-[var(--mimbar-card)] p-2 shadow-xs'
                }`}
              >
                <SlotMediaViewport
                  slot={slot}
                  mode="output"
                  desktopBackgroundUrl={dto.desktopBackgroundUrl}
                />

                {/* Zona hover pojok kiri atas untuk label slot & kontrol viewer */}
                <div className="group/corner absolute top-0 left-0 z-10 p-3">
                  <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]/95 px-3 py-1.5 text-xs font-medium text-[var(--mimbar-text)] opacity-0 shadow-sm backdrop-blur-xs transition-opacity duration-200 group-hover/corner:opacity-100">
                    <span className="font-semibold">{slot.name}</span>
                    {dto.layoutMode === 'spotlight' && activeSlots.length > 1 && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          setSpotlightSlot(slot.id)
                        }}
                        disabled={
                          (activeSlots.some((s) => s.id === dto.spotlightSlotId)
                            ? dto.spotlightSlotId
                            : activeSlots[0]?.id) === slot.id
                        }
                        className="rounded-lg bg-[var(--mimbar-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--mimbar-text)] hover:bg-[var(--mimbar-accent)] hover:text-white disabled:bg-[var(--mimbar-accent)] disabled:text-white"
                      >
                        {(activeSlots.some((s) => s.id === dto.spotlightSlotId)
                          ? dto.spotlightSlotId
                          : activeSlots[0]?.id) === slot.id
                          ? '★ Utama'
                          : 'Jadikan Utama'}
                      </button>
                    )}
                    {slot.media && (
                      <div className="border-l border-[var(--mimbar-border)] pl-2">
                        <SlotViewerToolbar slot={slot} compact />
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
          className={`flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-center gap-2 rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]/95 px-4 py-2.5 shadow-md backdrop-blur-sm transition-all duration-200 ${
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

          {focusedActiveSlot && (
            <>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Pilih slot yang dikontrol"
                  value={focusedActiveSlot.id}
                  onChange={(event) => {
                    selectSlot(event.target.value)
                    event.currentTarget.blur()
                  }}
                  className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2 py-1 text-xs font-semibold text-[var(--mimbar-text)] outline-none focus:border-[var(--mimbar-accent)]"
                >
                  {activeSlots.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.name}
                    </option>
                  ))}
                </select>
                {dto.layoutMode === 'spotlight' && activeSlots.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSpotlightSlot(focusedActiveSlot.id)}
                    disabled={
                      (activeSlots.some((s) => s.id === dto.spotlightSlotId)
                        ? dto.spotlightSlotId
                        : activeSlots[0]?.id) === focusedActiveSlot.id
                    }
                    className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--mimbar-text)] hover:bg-[var(--mimbar-accent)] hover:text-white disabled:border-[var(--mimbar-accent)] disabled:bg-[var(--mimbar-accent)] disabled:text-white"
                  >
                    {(activeSlots.some((s) => s.id === dto.spotlightSlotId)
                      ? dto.spotlightSlotId
                      : activeSlots[0]?.id) === focusedActiveSlot.id
                      ? '★ Utama'
                      : 'Jadikan Utama'}
                  </button>
                )}
                {focusedActiveSlot.media && <SlotViewerToolbar slot={focusedActiveSlot} compact />}
              </div>
              <div className="h-5 w-px bg-[var(--mimbar-border)]" />
            </>
          )}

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
