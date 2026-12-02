import type { RemoteCommand } from '@shared/ipc-contract'
import type { SlotDto } from '../../application/dto/stage.dto'
import { MAX_SLOT_ZOOM, MIN_SLOT_ZOOM } from '../../domain/entities/slot'
import { useStageStore } from '../store/stage.store'

interface SlotViewerToolbarProps {
  slot: SlotDto
  compact?: boolean
  onCommand?: (command: RemoteCommand) => void
}

export function SlotViewerToolbar({ slot, compact = false, onCommand }: SlotViewerToolbarProps) {
  const stepPdfPage = useStageStore((state) => state.stepPdfPage)
  const changePdfPage = useStageStore((state) => state.changePdfPage)
  const stepSlotZoom = useStageStore((state) => state.stepSlotZoom)
  const rotateSlotClockwise = useStageStore((state) => state.rotateSlotClockwise)
  const toggleSlotFitMode = useStageStore((state) => state.toggleSlotFitMode)
  const resetSlotView = useStageStore((state) => state.resetSlotView)
  const toggleSlotVideo = useStageStore((state) => state.toggleSlotVideo)

  const handleZoom = (delta: number) => {
    if (onCommand) {
      onCommand({ type: 'stepSlotZoom', slotId: slot.id, delta })
    } else {
      stepSlotZoom(slot.id, delta)
    }
  }

  const handleResetView = () => {
    if (onCommand) {
      onCommand({ type: 'resetSlotView', slotId: slot.id })
    } else {
      resetSlotView(slot.id)
    }
  }

  const handleToggleFit = () => {
    if (onCommand) {
      onCommand({ type: 'toggleSlotFitMode', slotId: slot.id })
    } else {
      toggleSlotFitMode(slot.id)
    }
  }

  const handleRotate = () => {
    if (onCommand) {
      onCommand({ type: 'rotateSlot', slotId: slot.id })
    } else {
      rotateSlotClockwise(slot.id)
    }
  }

  const handleStepPage = (delta: -1 | 1) => {
    if (onCommand) {
      onCommand({ type: 'stepPdfPage', slotId: slot.id, delta })
    } else {
      stepPdfPage(slot.id, delta)
    }
  }

  const handleToggleVideo = () => {
    if (onCommand) {
      onCommand({ type: 'toggleSlotVideo', slotId: slot.id })
    } else {
      void toggleSlotVideo(slot.id)
    }
  }

  if (!slot.media) return null

  const isPdf = slot.media.type === 'pdf'
  const isVideo = slot.media.type === 'video'
  const totalPages = slot.media.totalPages
  const zoomPercent = Math.round(slot.zoom * 100)
  const hasCustomView = slot.zoom !== 1 || slot.rotation !== 0 || slot.fitMode !== 'page'

  return (
    <div
      onClick={(event) => event.stopPropagation()}
      className={`flex flex-wrap items-center gap-1 text-xs text-[var(--mimbar-text)] ${
        compact
          ? ''
          : 'rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2 py-1'
      }`}
    >
      {/* Zoom out / percent / zoom in */}
      <button
        type="button"
        title="Perkecil"
        aria-label="Perkecil tampilan"
        disabled={slot.zoom <= MIN_SLOT_ZOOM}
        onClick={() => handleZoom(-0.25)}
        className="rounded px-1.5 py-0.5 font-semibold hover:bg-[var(--mimbar-card)] disabled:opacity-35"
      >
        −
      </button>
      <button
        type="button"
        title={hasCustomView ? 'Reset tampilan (100%)' : 'Tingkat zoom'}
        onClick={handleResetView}
        className="min-w-10 rounded px-1 py-0.5 text-center text-[11px] font-medium tabular-nums hover:bg-[var(--mimbar-card)]"
      >
        {zoomPercent}%
      </button>
      <button
        type="button"
        title="Perbesar"
        aria-label="Perbesar tampilan"
        disabled={slot.zoom >= MAX_SLOT_ZOOM}
        onClick={() => handleZoom(0.25)}
        className="rounded px-1.5 py-0.5 font-semibold hover:bg-[var(--mimbar-card)] disabled:opacity-35"
      >
        +
      </button>

      {/* Fit mode (halaman / lebar) */}
      {isPdf && (
        <button
          type="button"
          title={slot.fitMode === 'width' ? 'Sesuaikan halaman penuh' : 'Sesuaikan lebar layar'}
          aria-label="Ubah mode tampilan halaman"
          onClick={handleToggleFit}
          className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors ${
            slot.fitMode === 'width'
              ? 'bg-[var(--mimbar-accent)] text-white'
              : 'hover:bg-[var(--mimbar-card)] text-[var(--mimbar-text-muted)]'
          }`}
        >
          {slot.fitMode === 'width' ? 'Lebar' : 'Penuh'}
        </button>
      )}

      {/* Putar 90 derajat */}
      <button
        type="button"
        title={`Putar 90° (saat ini ${slot.rotation}°)`}
        aria-label="Putar 90 derajat"
        onClick={handleRotate}
        className="rounded px-1.5 py-0.5 text-xs font-medium hover:bg-[var(--mimbar-card)]"
      >
        ↻
      </button>

      {/* Putar / Jeda video */}
      {isVideo && (
        <button
          type="button"
          title={slot.videoPaused ? 'Putar video (Spasi)' : 'Jeda video (Spasi)'}
          aria-label={slot.videoPaused ? 'Putar video' : 'Jeda video'}
          onClick={handleToggleVideo}
          className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
            slot.videoPaused
              ? 'bg-[var(--mimbar-accent)] text-white'
              : 'bg-[var(--mimbar-card)] text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]'
          }`}
        >
          {slot.videoPaused ? '▶ Putar' : '⏸ Jeda'}
        </button>
      )}

      {/* Navigasi halaman PDF */}
      {isPdf && (
        <div className="ml-auto flex items-center gap-1 border-l border-[var(--mimbar-border)] pl-1.5">
          <button
            type="button"
            aria-label="Halaman PDF sebelumnya"
            disabled={slot.page <= 1}
            onClick={() => handleStepPage(-1)}
            className="rounded px-1.5 py-0.5 font-medium hover:bg-[var(--mimbar-card)] disabled:opacity-35"
          >
            ‹
          </button>
          {!onCommand ? (
            <input
              type="number"
              min={1}
              max={totalPages ?? undefined}
              value={slot.page}
              aria-label="Nomor halaman PDF"
              onChange={(event) => {
                const val = Number.parseInt(event.target.value, 10)
                if (!Number.isNaN(val)) {
                  changePdfPage(slot.id, val)
                }
              }}
              className="w-10 rounded border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-1 py-0.5 text-center text-[11px] tabular-nums outline-none focus:border-[var(--mimbar-accent)]"
            />
          ) : (
            <span className="px-1 text-[11px] font-medium tabular-nums">{slot.page}</span>
          )}
          <span className="text-[11px] text-[var(--mimbar-text-muted)] tabular-nums">
            {totalPages ? `/ ${totalPages}` : ''}
          </span>
          <button
            type="button"
            aria-label="Halaman PDF berikutnya"
            disabled={totalPages !== undefined && slot.page >= totalPages}
            onClick={() => handleStepPage(1)}
            className="rounded px-1.5 py-0.5 font-medium hover:bg-[var(--mimbar-card)] disabled:opacity-35"
          >
            ›
          </button>
        </div>
      )}
    </div>
  )
}
