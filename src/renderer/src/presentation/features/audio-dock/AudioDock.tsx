import { useState } from 'react'
import { useStageStore } from '../../store/stage.store'

export function AudioDock() {
  const [playlistOpen, setPlaylistOpen] = useState(false)
  const audioChannel = useStageStore((state) => state.dto.audioChannel)
  const addAudioTracks = useStageStore((state) => state.addAudioTracks)
  const selectAudioTrack = useStageStore((state) => state.selectAudioTrack)
  const removeAudioTrack = useStageStore((state) => state.removeAudioTrack)
  const nextAudioTrack = useStageStore((state) => state.nextAudioTrack)
  const previousAudioTrack = useStageStore((state) => state.previousAudioTrack)
  const toggleAudioPlayback = useStageStore((state) => state.toggleAudioPlayback)
  const setAudioVolume = useStageStore((state) => state.setAudioVolume)
  const setAudioLoop = useStageStore((state) => state.setAudioLoop)

  const playlist = audioChannel.playlist
  const hasTrack = Boolean(audioChannel.track)
  const hasMultiple = playlist.length > 1

  return (
    <footer
      aria-label="Musik latar"
      className="border-t border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-6 py-3.5"
    >
      {playlistOpen && playlist.length > 0 && (
        <div className="mb-3 max-h-36 overflow-y-auto rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-2">
          <div className="flex flex-col gap-1">
            {playlist.map((track, index) => {
              const isCurrent = index === audioChannel.currentTrackIndex
              return (
                <div
                  key={`${track.location}-${index}`}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                    isCurrent
                      ? 'bg-[var(--mimbar-accent-soft)] font-semibold text-[var(--mimbar-text)]'
                      : 'text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-surface)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void selectAudioTrack(index)}
                    className="flex-1 truncate text-left"
                  >
                    {index + 1}. {track.fileName}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${track.fileName}`}
                    onClick={() => void removeAudioTrack(index)}
                    className="rounded px-1.5 py-0.5 text-[11px] hover:bg-[var(--mimbar-card)]"
                  >
                    Hapus
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {hasMultiple && (
            <button
              type="button"
              aria-label="Lagu sebelumnya"
              onClick={() => void previousAudioTrack()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] text-xs font-semibold text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]"
            >
              ‹
            </button>
          )}

          <button
            type="button"
            disabled={!hasTrack}
            onClick={() => void toggleAudioPlayback()}
            title="Putar / jeda musik latar (tombol N)"
            className="inline-flex h-9 min-w-24 items-center justify-center rounded-lg bg-[var(--mimbar-accent)] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {audioChannel.playing ? 'Jeda (N)' : 'Putar (N)'}
          </button>

          {hasMultiple && (
            <button
              type="button"
              aria-label="Lagu berikutnya"
              onClick={() => void nextAudioTrack()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] text-xs font-semibold text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]"
            >
              ›
            </button>
          )}

          <div className="min-w-0 pl-1">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--mimbar-text-muted)]">
              Musik Latar{' '}
              {playlist.length > 0
                ? `(${audioChannel.currentTrackIndex + 1}/${playlist.length})`
                : ''}
            </p>
            <p className="max-w-64 truncate text-sm font-medium text-[var(--mimbar-text)]">
              {audioChannel.track ? audioChannel.track.fileName : 'Belum ada lagu dipilih'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2.5">
            <label
              htmlFor="audio-channel-volume"
              className="text-xs text-[var(--mimbar-text-muted)]"
            >
              Volume
            </label>
            <input
              id="audio-channel-volume"
              type="range"
              min={0}
              max={100}
              value={audioChannel.volume}
              onChange={(event) => setAudioVolume(Number(event.target.value))}
              className="h-1.5 w-28 cursor-pointer accent-[var(--mimbar-accent)]"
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

          {playlist.length > 0 && (
            <button
              type="button"
              onClick={() => setPlaylistOpen((prev) => !prev)}
              className="rounded-lg border border-[var(--mimbar-border)] px-3 py-2 text-xs font-medium text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-surface)] hover:text-[var(--mimbar-text)]"
            >
              {playlistOpen ? 'Tutup daftar' : `Playlist (${playlist.length})`}
            </button>
          )}

          <button
            type="button"
            onClick={() => void addAudioTracks()}
            className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3.5 py-2 text-xs font-medium text-[var(--mimbar-text)] transition-colors hover:bg-[var(--mimbar-border)]"
          >
            {hasTrack ? 'Tambah lagu' : 'Pilih lagu'}
          </button>
        </div>
      </div>
    </footer>
  )
}
