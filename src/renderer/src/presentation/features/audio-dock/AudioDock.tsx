import { useStageStore } from '../../store/stage.store'

export function AudioDock() {
  const audioChannel = useStageStore((state) => state.dto.audioChannel)
  const assignAudioTrack = useStageStore((state) => state.assignAudioTrack)
  const toggleAudioPlayback = useStageStore((state) => state.toggleAudioPlayback)
  const setAudioVolume = useStageStore((state) => state.setAudioVolume)
  const setAudioLoop = useStageStore((state) => state.setAudioLoop)

  const hasTrack = Boolean(audioChannel.track)

  return (
    <footer
      aria-label="Musik latar"
      className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-6 py-3.5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          disabled={!hasTrack}
          onClick={() => void toggleAudioPlayback()}
          title="Putar / jeda musik latar (tombol N)"
          className="inline-flex h-9 min-w-24 items-center justify-center rounded-lg bg-[var(--mimbar-accent)] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {audioChannel.playing ? 'Jeda (N)' : 'Putar (N)'}
        </button>

        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--mimbar-text-muted)]">
            Musik Latar
          </p>
          <p className="max-w-64 truncate text-sm font-medium text-[var(--mimbar-text)]">
            {audioChannel.track ? audioChannel.track.fileName : 'Belum ada lagu dipilih'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <div className="flex items-center gap-2.5">
          <label htmlFor="audio-channel-volume" className="text-xs text-[var(--mimbar-text-muted)]">
            Volume
          </label>
          <input
            id="audio-channel-volume"
            type="range"
            min={0}
            max={100}
            value={audioChannel.volume}
            onChange={(event) => setAudioVolume(Number(event.target.value))}
            className="h-1.5 w-32 cursor-pointer accent-[var(--mimbar-accent)]"
          />
          <span className="w-9 text-right text-xs font-medium tabular-nums text-[var(--mimbar-text)]">
            {audioChannel.volume}%
          </span>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--mimbar-text)]">
          <input
            type="checkbox"
            checked={audioChannel.loop}
            onChange={(event) => setAudioLoop(event.target.checked)}
            className="h-4 w-4 rounded accent-[var(--mimbar-accent)]"
          />
          Ulangi
        </label>

        <button
          type="button"
          onClick={() => void assignAudioTrack()}
          className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3.5 py-2 text-xs font-medium text-[var(--mimbar-text)] transition-colors hover:bg-[var(--mimbar-border)]"
        >
          {hasTrack ? 'Ganti lagu' : 'Pilih lagu'}
        </button>
      </div>
    </footer>
  )
}
