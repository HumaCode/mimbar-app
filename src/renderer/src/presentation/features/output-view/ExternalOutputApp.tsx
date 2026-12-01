import { useEffect, useState } from 'react'
import type { StageDto } from '../../../application/dto/stage.dto'
import { SlotMediaViewport } from '../../components/SlotMediaViewport'
import { useHudVisibility } from '../../hooks/use-hud-visibility'

export function ExternalOutputApp() {
  const [dto, setDto] = useState<StageDto | null>(null)
  const { visible: hudVisible } = useHudVisibility(true)

  useEffect(() => {
    if (!window.mimbarApi) return
    const unsubscribe = window.mimbarApi.onOutputStateUpdate((nextState) => {
      setDto(nextState as StageDto)
    })

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        window.mimbarApi?.dispatchRemoteAction({ type: 'closeOutput' })
      }
    }
    window.addEventListener('keydown', handleEsc)

    return () => {
      unsubscribe()
      window.removeEventListener('keydown', handleEsc)
    }
  }, [])

  if (!dto) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[var(--mimbar-output-bg)] text-sm text-[var(--mimbar-text-muted)]">
        Menunggu sinkronisasi layar...
      </div>
    )
  }

  const activeSlots = dto.slots.filter((slot) => slot.active)
  const cellMap = new Map(dto.layout.cells.map((cell) => [cell.slotId, cell]))

  return (
    <div className="flex h-screen w-screen flex-col bg-[var(--mimbar-output-bg)] text-[var(--mimbar-text)]">
      {activeSlots.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-base font-medium">Belum ada slot yang tayang</p>
          <p className="mt-1.5 text-sm text-[var(--mimbar-text-muted)]">
            Aktifkan slot dari papan kontrol atau remote HP.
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
                <div
                  className={`pointer-events-none absolute top-3 left-3 rounded-full border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]/90 px-3 py-1 text-xs font-medium shadow-xs transition-opacity duration-200 ${
                    hudVisible ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {slot.name}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

