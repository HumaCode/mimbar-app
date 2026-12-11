import { useEffect, useState } from 'react'
import type { StageDto } from '../../../application/dto/stage.dto'
import { SlotMediaViewport } from '../../components/SlotMediaViewport'
import { SlotViewerToolbar } from '../../components/SlotViewerToolbar'
import { useSingleLayerTransition } from '../../hooks/use-single-layer-transition'
import { OutputBackdrop } from '../../components/OutputBackdrop'
import { OutputOverlay, useFreezableDto } from '../../components/OutputOverlay'

export function ExternalOutputApp() {
  const [liveDto, setDto] = useState<StageDto | null>(null)
  const dto = useFreezableDto(liveDto)
  const activeSlots = dto ? dto.slots.filter((slot) => slot.active) : []
  const singleActiveSlot =
    activeSlots.find((slot) => slot.id === dto?.selectedSlotId && Boolean(slot.media)) ??
    activeSlots.find((slot) => Boolean(slot.media)) ??
    activeSlots[0]
  const activeLayerKey = singleActiveSlot?.id ?? '__empty__'
  const outgoingLayerKey = useSingleLayerTransition(activeLayerKey)

  useEffect(() => {
    if (!window.mimbarApi) return
    let cancelled = false
    const unsubscribe = window.mimbarApi.onOutputStateUpdate((nextState) => {
      setDto(nextState as StageDto)
    })

    void window.mimbarApi.getOutputState().then((initialState) => {
      if (!cancelled && initialState) {
        setDto((prev) => prev ?? (initialState as StageDto))
      }
    })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        window.mimbarApi?.dispatchRemoteAction({ type: 'closeOutput' })
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      cancelled = true
      unsubscribe()
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  if (!dto) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[var(--mimbar-output-bg)] text-sm text-[var(--mimbar-text-muted)]">
        Menunggu sinkronisasi layar...
      </div>
    )
  }

  const cellMap = new Map(dto.layout.cells.map((cell) => [cell.slotId, cell]))

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[var(--mimbar-output-bg)] text-[var(--mimbar-text)]">
      {dto.layoutMode === 'single' ? (
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <div
            className={`absolute inset-0 flex flex-col bg-[var(--mimbar-output-bg)] will-change-[opacity] ${
              activeLayerKey === '__empty__'
                ? 'z-20 opacity-100 transition-opacity duration-[420ms] ease-out'
                : outgoingLayerKey === '__empty__'
                  ? 'pointer-events-none z-10 opacity-100'
                  : 'pointer-events-none z-0 opacity-0'
            }`}
          >
            {dto.desktopBackgroundUrl ? (
              <div className="flex-1 overflow-hidden">
                <OutputBackdrop
                  src={dto.desktopBackgroundUrl}
                  alt="Latar belakang desktop"
                  style={{ imageRendering: 'auto' }}
                  className="h-full w-full select-none object-cover"
                />
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <p className="text-base font-medium">Belum ada slot yang tayang</p>
                <p className="mt-1.5 text-sm text-[var(--mimbar-text-muted)]">
                  Aktifkan slot dari papan kontrol atau remote HP.
                </p>
              </div>
            )}
          </div>

          {dto.slots.map((slot) => {
            const isVisible = activeLayerKey === slot.id
            const isOutgoing = outgoingLayerKey === slot.id
            const isWallpaperFallback = !slot.media && Boolean(dto.desktopBackgroundUrl)
            return (
              <div
                key={slot.id}
                onClick={() => {
                  if (isVisible) {
                    window.mimbarApi?.dispatchRemoteAction({ type: 'selectSlot', slotId: slot.id })
                  }
                }}
                aria-hidden={!isVisible}
                className={`absolute inset-0 flex h-full w-full items-center justify-center overflow-hidden will-change-[opacity] ${
                  isWallpaperFallback
                    ? 'bg-[var(--mimbar-output-bg)] p-0'
                    : 'bg-[var(--mimbar-card)] p-0'
                } ${
                  isVisible
                    ? 'pointer-events-auto z-20 opacity-100 transition-opacity duration-[420ms] ease-out'
                    : isOutgoing
                      ? 'pointer-events-none z-10 opacity-100'
                      : 'pointer-events-none hidden z-0 opacity-0'
                }`}
              >
                <SlotMediaViewport
                  slot={slot}
                  mode="output"
                  desktopBackgroundUrl={dto.desktopBackgroundUrl}
                  onToggleVideo={() =>
                    window.mimbarApi?.dispatchRemoteAction({
                      type: 'toggleSlotVideo',
                      slotId: slot.id,
                    })
                  }
                  onScrollRatioChange={(leftRatio, topRatio) =>
                    window.mimbarApi?.dispatchRemoteAction({
                      type: 'setSlotScroll',
                      slotId: slot.id,
                      leftRatio,
                      topRatio,
                    })
                  }
                  onVideoMetrics={(currentTime, duration) =>
                    window.mimbarApi?.dispatchRemoteAction({
                      type: 'reportSlotVideoMetrics',
                      slotId: slot.id,
                      currentTime,
                      duration,
                    })
                  }
                />
                {isVisible && (
                  <div className="group/corner absolute top-0 left-0 z-10 p-3">
                    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]/95 px-3 py-1.5 text-xs font-medium text-[var(--mimbar-text)] opacity-0 shadow-sm backdrop-blur-xs transition-opacity duration-200 group-hover/corner:opacity-100">
                      <span className="font-semibold">{slot.name}</span>
                      {slot.media && (
                        <div className="border-l border-[var(--mimbar-border)] pl-2">
                          <SlotViewerToolbar
                            slot={slot}
                            compact
                            onCommand={(cmd) => window.mimbarApi?.dispatchRemoteAction(cmd)}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : activeSlots.length === 0 ? (
        dto.desktopBackgroundUrl ? (
          <div className="flex-1 overflow-hidden">
            <OutputBackdrop
              src={dto.desktopBackgroundUrl}
              alt="Latar belakang desktop"
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <p className="text-base font-medium">Belum ada slot yang tayang</p>
            <p className="mt-1.5 text-sm text-[var(--mimbar-text-muted)]">
              Aktifkan slot dari papan kontrol atau remote HP.
            </p>
          </div>
        )
      ) : (
        <div
          className="grid min-h-0 flex-1 gap-px p-0"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, dto.layout.columns)}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${Math.max(1, dto.layout.rows)}, minmax(0, 1fr))`,
          }}
        >
          {activeSlots.map((slot) => {
            const cell = cellMap.get(slot.id)
            const isWallpaperFallback = !slot.media && Boolean(dto.desktopBackgroundUrl)
            const isSelected = slot.id === dto.selectedSlotId
            return (
              <div
                key={slot.id}
                onClick={() =>
                  window.mimbarApi?.dispatchRemoteAction({ type: 'selectSlot', slotId: slot.id })
                }
                style={
                  cell
                    ? {
                        gridColumn: `${cell.columnStart} / span ${cell.columnSpan}`,
                        gridRow: `${cell.rowStart} / span ${cell.rowSpan}`,
                      }
                    : undefined
                }
                className={`relative flex h-full min-h-0 w-full min-w-0 animate-[mimbar-enter_350ms_ease-out] items-center justify-center overflow-hidden p-0 ${
                  isWallpaperFallback
                    ? ''
                    : `bg-[var(--mimbar-card)] ${
                        isSelected && activeSlots.length > 1
                          ? 'ring-2 ring-inset ring-[var(--mimbar-accent)]'
                          : ''
                      }`
                }`}
              >
                <SlotMediaViewport
                  slot={slot}
                  mode="output"
                  desktopBackgroundUrl={dto.desktopBackgroundUrl}
                  onToggleVideo={() =>
                    window.mimbarApi?.dispatchRemoteAction({
                      type: 'toggleSlotVideo',
                      slotId: slot.id,
                    })
                  }
                  onScrollRatioChange={(leftRatio, topRatio) =>
                    window.mimbarApi?.dispatchRemoteAction({
                      type: 'setSlotScroll',
                      slotId: slot.id,
                      leftRatio,
                      topRatio,
                    })
                  }
                  onVideoMetrics={(currentTime, duration) =>
                    window.mimbarApi?.dispatchRemoteAction({
                      type: 'reportSlotVideoMetrics',
                      slotId: slot.id,
                      currentTime,
                      duration,
                    })
                  }
                />
                <div className="group/corner absolute top-0 left-0 z-10 p-3">
                  <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)]/95 px-3 py-1.5 text-xs font-medium text-[var(--mimbar-text)] opacity-0 shadow-sm backdrop-blur-xs transition-opacity duration-200 group-hover/corner:opacity-100">
                    <span className="font-semibold">{slot.name}</span>
                    {dto.layoutMode === 'spotlight' && activeSlots.length > 1 && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          window.mimbarApi?.dispatchRemoteAction({
                            type: 'setSpotlightSlot',
                            slotId: slot.id,
                          })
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
                        <SlotViewerToolbar
                          slot={slot}
                          compact
                          onCommand={(cmd) => window.mimbarApi?.dispatchRemoteAction(cmd)}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <OutputOverlay overlay={dto.overlay} backgroundUrl={dto.desktopBackgroundUrl} />
    </div>
  )
}
