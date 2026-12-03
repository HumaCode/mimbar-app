import type { RemoteCommand } from '@shared/ipc-contract'
import type { SlotDto } from '../../application/dto/stage.dto'
import { MAX_SLOT_ZOOM, MIN_SLOT_ZOOM } from '../../domain/entities/slot'
import { useStageStore } from '../store/stage.store'
import { formatDuration } from './SlotMediaViewport'

interface SlotViewerToolbarProps {
  slot: SlotDto
  compact?: boolean
  hideSeekbar?: boolean
  onCommand?: (command: RemoteCommand) => void
}

export function SlotViewerToolbar({
  slot,
  compact = false,
  hideSeekbar = false,
  onCommand,
}: SlotViewerToolbarProps) {
  const stepPdfPage = useStageStore((state) => state.stepPdfPage)
  const changePdfPage = useStageStore((state) => state.changePdfPage)
  const stepSlotZoom = useStageStore((state) => state.stepSlotZoom)
  const rotateSlotClockwise = useStageStore((state) => state.rotateSlotClockwise)
  const toggleSlotFitMode = useStageStore((state) => state.toggleSlotFitMode)
  const resetSlotView = useStageStore((state) => state.resetSlotView)
  const toggleSlotVideo = useStageStore((state) => state.toggleSlotVideo)
  const toggleSlotVideoAutoplay = useStageStore((state) => state.toggleSlotVideoAutoplay)
  const seekSlotVideo = useStageStore((state) => state.seekSlotVideo)
  const downloadSlotYouTubeVideo = useStageStore((state) => state.downloadSlotYouTubeVideo)
  const slotLinkTask = useStageStore((state) => state.slotLinkTasks[slot.id])
  const videoMetrics = useStageStore((state) => state.videoMetrics[slot.id])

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

  const handleSeekVideo = (time: number) => {
    if (onCommand) {
      onCommand({ type: 'seekSlotVideo', slotId: slot.id, time })
    } else {
      seekSlotVideo(slot.id, time)
    }
  }

  const handleToggleVideoAutoplay = () => {
    if (onCommand) {
      onCommand({ type: 'toggleSlotVideoAutoplay', slotId: slot.id })
    } else {
      toggleSlotVideoAutoplay(slot.id)
    }
  }

  if (!slot.media) return null

  const isPdf = slot.media.type === 'pdf'
  const isVideo = slot.media.type === 'video'
  const youtubeVideoId =
    isVideo && slot.media.location.startsWith('youtube:')
      ? slot.media.location.slice('youtube:'.length)
      : null
  const totalPages = slot.media.totalPages
  const zoomPercent = Math.round(slot.zoom * 100)
  const hasCustomView = slot.zoom !== 1 || slot.rotation !== 0 || slot.fitMode !== 'page'

  return (
    <div
      onClick={(event) => event.stopPropagation()}
      className={`flex flex-col gap-2 text-xs text-[var(--mimbar-text)] ${
        compact
          ? ''
          : 'rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2.5 py-2'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Grup kontrol tampilan: Zoom & Putar */}
        <div className="flex items-center gap-0.5 rounded-lg bg-[var(--mimbar-card)]/70 px-1 py-0.5">
          <button
            type="button"
            title="Perkecil"
            aria-label="Perkecil tampilan"
            disabled={slot.zoom <= MIN_SLOT_ZOOM}
            onClick={() => handleZoom(-0.25)}
            className="rounded px-1.5 py-0.5 font-semibold hover:bg-[var(--mimbar-surface)] disabled:opacity-35"
          >
            −
          </button>
          <button
            type="button"
            title={hasCustomView ? 'Reset tampilan (100%)' : 'Tingkat zoom'}
            onClick={handleResetView}
            className="min-w-10 rounded px-1 py-0.5 text-center text-[11px] font-medium tabular-nums hover:bg-[var(--mimbar-surface)]"
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            title="Perbesar"
            aria-label="Perbesar tampilan"
            disabled={slot.zoom >= MAX_SLOT_ZOOM}
            onClick={() => handleZoom(0.25)}
            className="rounded px-1.5 py-0.5 font-semibold hover:bg-[var(--mimbar-surface)] disabled:opacity-35"
          >
            +
          </button>

          {isPdf && (
            <button
              type="button"
              title={slot.fitMode === 'width' ? 'Sesuaikan halaman penuh' : 'Sesuaikan lebar layar'}
              aria-label="Ubah mode tampilan halaman"
              onClick={handleToggleFit}
              className={`ml-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors ${
                slot.fitMode === 'width'
                  ? 'bg-[var(--mimbar-accent)] text-white'
                  : 'text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-surface)]'
              }`}
            >
              {slot.fitMode === 'width' ? 'Lebar' : 'Penuh'}
            </button>
          )}

          <button
            type="button"
            title={`Putar 90° (saat ini ${slot.rotation}°)`}
            aria-label="Putar 90 derajat"
            onClick={handleRotate}
            className="rounded px-1.5 py-0.5 text-xs font-medium hover:bg-[var(--mimbar-surface)]"
          >
            ↻
          </button>
        </div>

        {/* Grup kontrol pemutaran video */}
        {isVideo && (
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              title={slot.videoPaused ? 'Putar video (Spasi)' : 'Jeda video (Spasi)'}
              aria-label={slot.videoPaused ? 'Putar video' : 'Jeda video'}
              onClick={handleToggleVideo}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                slot.videoPaused
                  ? 'bg-[var(--mimbar-accent)] text-white shadow-2xs'
                  : 'border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]'
              }`}
            >
              {slot.videoPaused ? '▶ Putar' : '⏸ Jeda'}
            </button>
            <button
              type="button"
              title="Ulang video dari awal (0:00)"
              aria-label="Ulang video dari awal"
              onClick={() => handleSeekVideo(0)}
              className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2 py-1 text-[11px] font-medium text-[var(--mimbar-text-muted)] transition-colors hover:bg-[var(--mimbar-border)] hover:text-[var(--mimbar-text)]"
            >
              ⏮ Ulang
            </button>
            <button
              type="button"
              title={
                slot.videoAutoplay
                  ? 'Autoplay aktif: video langsung diputar saat slot tayang'
                  : 'Autoplay mati: video tidak langsung diputar saat slot tayang (manual)'
              }
              aria-pressed={slot.videoAutoplay}
              onClick={handleToggleVideoAutoplay}
              className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                slot.videoAutoplay
                  ? 'border-[var(--mimbar-accent)]/40 bg-[var(--mimbar-accent-soft)] text-[var(--mimbar-accent)]'
                  : 'border-[var(--mimbar-border)] bg-[var(--mimbar-card)] text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-border)]'
              }`}
            >
              {slot.videoAutoplay ? 'Autoplay: On' : 'Autoplay: Off'}
            </button>
            {youtubeVideoId && !compact && (
              <button
                type="button"
                disabled={Boolean(slotLinkTask)}
                title="Unduh video YouTube ini ke penyimpanan lokal agar bebas iklan & bisa diputar offline"
                onClick={() =>
                  void downloadSlotYouTubeVideo(
                    slot.id,
                    youtubeVideoId,
                    slot.media?.fileName ?? 'youtube-video',
                  )
                }
                className="rounded-lg border border-[var(--mimbar-accent)]/40 bg-[var(--mimbar-accent-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--mimbar-accent)] transition-opacity hover:opacity-90 disabled:opacity-70"
              >
                {slotLinkTask
                  ? slotLinkTask.stage === 'preparing'
                    ? 'Menyiapkan...'
                    : `${slotLinkTask.percent}%`
                  : '⬇ Unduh Offline'}
              </button>
            )}
          </div>
        )}

        {/* Navigasi halaman PDF */}
        {isPdf && (
          <div className="ml-auto flex items-center gap-1 rounded-lg bg-[var(--mimbar-card)]/75 px-1 py-0.5">
            <button
              type="button"
              title="Halaman sebelumnya (←)"
              aria-label="Halaman PDF sebelumnya"
              disabled={slot.page <= 1}
              onClick={() => handleStepPage(-1)}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] text-[var(--mimbar-text)] shadow-2xs transition-all hover:border-[var(--mimbar-accent)]/50 hover:bg-[var(--mimbar-accent-soft)] hover:text-[var(--mimbar-accent)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--mimbar-border)] disabled:hover:bg-[var(--mimbar-card)] disabled:hover:text-[var(--mimbar-text)]"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M12.5 15L7.5 10L12.5 5" />
              </svg>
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
                className="h-6 w-10 rounded-md border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-1 text-center text-[11px] font-semibold tabular-nums outline-none focus:border-[var(--mimbar-accent)]"
              />
            ) : (
              <span className="px-1.5 text-[11px] font-semibold tabular-nums">{slot.page}</span>
            )}
            <span className="px-0.5 text-[11px] font-medium text-[var(--mimbar-text-muted)] tabular-nums">
              {totalPages ? `/ ${totalPages}` : ''}
            </span>
            <button
              type="button"
              title="Halaman berikutnya (→)"
              aria-label="Halaman PDF berikutnya"
              disabled={totalPages !== undefined && slot.page >= totalPages}
              onClick={() => handleStepPage(1)}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] text-[var(--mimbar-text)] shadow-2xs transition-all hover:border-[var(--mimbar-accent)]/50 hover:bg-[var(--mimbar-accent-soft)] hover:text-[var(--mimbar-accent)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--mimbar-border)] disabled:hover:bg-[var(--mimbar-card)] disabled:hover:text-[var(--mimbar-text)]"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M7.5 15L12.5 10L7.5 5" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Bar durasi khusus video lokal untuk menggeser ke detik tertentu / ulang dari 0 */}
      {isVideo && !youtubeVideoId && !hideSeekbar && (
        <VideoSeekbar
          slotName={slot.name}
          currentTime={videoMetrics?.currentTime ?? 0}
          duration={videoMetrics?.duration ?? 0}
          onSeek={handleSeekVideo}
        />
      )}
    </div>
  )
}

export function VideoSeekbar({
  slotName,
  currentTime,
  duration,
  onSeek,
}: {
  slotName: string
  currentTime: number
  duration: number
  onSeek: (time: number) => void
}) {
  const safeDuration = duration > 0 ? duration : 0
  const safeCurrentTime = Math.min(Math.max(0, currentTime), safeDuration || 0)

  return (
    <div className="flex w-full items-center gap-2 border-t border-[var(--mimbar-border)]/70 pt-1.5">
      <span className="min-w-8 text-[10px] font-medium text-[var(--mimbar-text-muted)] tabular-nums">
        {formatDuration(safeCurrentTime)}
      </span>
      <input
        type="range"
        min={0}
        max={safeDuration > 0 ? safeDuration : 1}
        step={0.1}
        value={safeDuration > 0 ? safeCurrentTime : 0}
        disabled={safeDuration <= 0}
        aria-label={`Durasi video ${slotName}`}
        onChange={(event) => onSeek(Number(event.target.value))}
        className="h-1.5 flex-1 cursor-pointer accent-[var(--mimbar-accent)] disabled:cursor-not-allowed disabled:opacity-45"
      />
      <span className="min-w-8 text-right text-[10px] font-medium text-[var(--mimbar-text-muted)] tabular-nums">
        {safeDuration > 0 ? formatDuration(safeDuration) : '--:--'}
      </span>
    </div>
  )
}
