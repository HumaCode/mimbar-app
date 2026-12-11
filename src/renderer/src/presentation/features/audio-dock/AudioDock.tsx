import { useState } from 'react'
import { VideoSeekbar } from '../../components/SlotViewerToolbar'
import { useFileDrop } from '../../hooks/use-file-drop'
import { useStageStore } from '../../store/stage.store'

export function AudioDock() {
  const [playlistOpen, setPlaylistOpen] = useState(false)
  const [youtubeFormOpen, setYoutubeFormOpen] = useState(false)
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const audioChannel = useStageStore((state) => state.dto.audioChannel)
  const channelAudioMetrics = useStageStore((state) => state.channelAudioMetrics)
  const youtubeAdding = useStageStore((state) => state.youtubeAdding)
  const youtubeDownloads = useStageStore((state) => state.youtubeDownloads)
  const addAudioTracks = useStageStore((state) => state.addAudioTracks)
  const addYouTubeAudioTrack = useStageStore((state) => state.addYouTubeAudioTrack)
  const downloadYouTubeTrack = useStageStore((state) => state.downloadYouTubeTrack)
  const selectAudioTrack = useStageStore((state) => state.selectAudioTrack)
  const removeAudioTrack = useStageStore((state) => state.removeAudioTrack)
  const nextAudioTrack = useStageStore((state) => state.nextAudioTrack)
  const previousAudioTrack = useStageStore((state) => state.previousAudioTrack)
  const toggleAudioPlayback = useStageStore((state) => state.toggleAudioPlayback)
  const seekAudioChannel = useStageStore((state) => state.seekAudioChannel)
  const setAudioVolume = useStageStore((state) => state.setAudioVolume)
  const setAudioLoop = useStageStore((state) => state.setAudioLoop)
  const addDroppedAudioTracks = useStageStore((state) => state.addDroppedAudioTracks)
  const { dragging, dropProps } = useFileDrop((files) => {
    void addDroppedAudioTracks(files).then((added) => {
      if (added > 0) setPlaylistOpen(true)
    })
  })

  const playlist = audioChannel.playlist
  const hasTrack = Boolean(audioChannel.track)
  const hasMultiple = playlist.length > 1
  const currentTrack = audioChannel.track
  const currentYouTubeId = currentTrack?.location.startsWith('youtube:')
    ? currentTrack.location.slice('youtube:'.length)
    : null
  const currentDownload = currentYouTubeId ? youtubeDownloads[currentYouTubeId] : undefined

  const handleSubmitYouTube = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = youtubeUrl.trim()
    if (!trimmed || youtubeAdding) return
    const ok = await addYouTubeAudioTrack(trimmed, true)
    if (ok) {
      setYoutubeUrl('')
      setYoutubeFormOpen(false)
    }
  }

  return (
    <footer
      aria-label="Musik latar"
      {...dropProps}
      className="relative border-t border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-6 py-3.5"
    >
      {dragging && (
        <div className="pointer-events-none absolute inset-1 z-30 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--mimbar-accent)] bg-[var(--mimbar-accent-soft)]/95 text-sm font-semibold text-[var(--mimbar-text)]">
          <span className="text-lg text-[var(--mimbar-accent)]">♫</span>
          Lepas untuk menambahkan ke playlist Musik Latar
          <span className="text-[11px] font-normal text-[var(--mimbar-text-muted)]">
            (bisa banyak file sekaligus)
          </span>
        </div>
      )}
      {youtubeFormOpen && (
        <form
          onSubmit={(event) => void handleSubmitYouTube(event)}
          className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-2.5"
        >
          <input
            type="url"
            value={youtubeUrl}
            onChange={(event) => setYoutubeUrl(event.target.value)}
            placeholder="Tempel link YouTube (contoh: https://www.youtube.com/watch?v=...)"
            autoFocus
            className="min-w-60 flex-1 rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-3 py-1.5 text-xs text-[var(--mimbar-text)] outline-none focus:border-[var(--mimbar-accent)]"
          />
          <button
            type="submit"
            disabled={!youtubeUrl.trim() || youtubeAdding}
            className="h-8 rounded-lg bg-[var(--mimbar-accent)] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45"
          >
            {youtubeAdding ? 'Memuat...' : 'Putar & Tambah'}
          </button>
          <button
            type="button"
            onClick={() => {
              setYoutubeFormOpen(false)
              setYoutubeUrl('')
            }}
            className="h-8 rounded-lg border border-[var(--mimbar-border)] px-3 text-xs font-medium text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-surface)]"
          >
            Batal
          </button>
        </form>
      )}

      {playlistOpen && playlist.length > 0 && (
        <div className="mb-3 max-h-36 overflow-y-auto rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-2">
          <div className="flex flex-col gap-1">
            {playlist.map((track, index) => {
              const isCurrent = index === audioChannel.currentTrackIndex
              const ytId = track.location.startsWith('youtube:')
                ? track.location.slice('youtube:'.length)
                : null
              const dl = ytId ? youtubeDownloads[ytId] : undefined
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
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span className="truncate">
                      {index + 1}. {track.fileName}
                    </span>
                    {ytId && (
                      <span className="shrink-0 rounded bg-[var(--mimbar-card)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--mimbar-text-muted)]">
                        YouTube
                      </span>
                    )}
                  </button>
                  {ytId && (
                    <button
                      type="button"
                      disabled={Boolean(dl)}
                      onClick={() => void downloadYouTubeTrack(ytId, track.fileName)}
                      className="shrink-0 rounded border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--mimbar-text)] hover:bg-[var(--mimbar-surface)] disabled:opacity-60"
                    >
                      {dl
                        ? dl.stage === 'preparing'
                          ? 'Menyiapkan...'
                          : `${dl.percent}%`
                        : '⬇ Unduh'}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Hapus ${track.fileName}`}
                    onClick={() => void removeAudioTrack(index)}
                    className="shrink-0 rounded px-1.5 py-0.5 text-[11px] hover:bg-[var(--mimbar-card)]"
                  >
                    Hapus
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 lg:flex-nowrap">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {hasMultiple && (
            <button
              type="button"
              aria-label="Lagu sebelumnya"
              onClick={() => void previousAudioTrack()}
              className="inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] text-xs font-semibold text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]"
            >
              ‹
            </button>
          )}

          <button
            type="button"
            disabled={!hasTrack}
            onClick={() => void toggleAudioPlayback()}
            title="Putar / jeda musik latar (tombol N)"
            aria-label={audioChannel.playing ? 'Jeda musik latar (N)' : 'Putar musik latar (N)'}
            className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3 pr-3.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
              audioChannel.playing
                ? 'border-[var(--mimbar-accent)] bg-[var(--mimbar-accent-soft)] text-[var(--mimbar-text)]'
                : 'border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className={`mimbar-vinyl-disc h-6 w-6 shrink-0 ${
                audioChannel.playing ? 'mimbar-vinyl-disc--playing' : ''
              }`}
            >
              <circle cx="12" cy="12" r="11" fill="#181816" />
              <path
                d="M 5.5 6.5 A 8.5 8.5 0 0 1 11.5 3.5"
                fill="none"
                stroke="#8c8c84"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
              <path
                d="M 18.5 17.5 A 8.5 8.5 0 0 1 12.5 20.5"
                fill="none"
                stroke="#6b6b64"
                strokeWidth="1"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="6.2" fill="none" stroke="#3c3c38" strokeWidth="0.6" />
              <circle cx="12" cy="12" r="4.2" fill="var(--mimbar-accent)" />
              <circle cx="14.2" cy="10.4" r="0.7" fill="#ffffff" opacity="0.9" />
              <circle cx="12" cy="12" r="1.3" fill="#ffffff" />
            </svg>
            <span>{audioChannel.playing ? 'Jeda (N)' : 'Putar (N)'}</span>
          </button>

          {hasMultiple && (
            <button
              type="button"
              aria-label="Lagu berikutnya"
              onClick={() => void nextAudioTrack()}
              className="inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] text-xs font-semibold text-[var(--mimbar-text)] hover:bg-[var(--mimbar-border)]"
            >
              ›
            </button>
          )}

          {hasTrack && (
            <button
              type="button"
              title="Ulang lagu dari awal (0:00)"
              aria-label="Ulang lagu dari awal"
              onClick={() => seekAudioChannel(0)}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2.5 text-xs font-medium text-[var(--mimbar-text-muted)] transition-colors hover:bg-[var(--mimbar-border)] hover:text-[var(--mimbar-text)]"
            >
              ⏮ Ulang
            </button>
          )}

          <div className="min-w-0 flex-1 pl-1">
            <div className="flex items-center gap-2">
              <p className="whitespace-nowrap text-[11px] font-medium uppercase tracking-wider text-[var(--mimbar-text-muted)]">
                Musik Latar{' '}
                {playlist.length > 0
                  ? `(${audioChannel.currentTrackIndex + 1}/${playlist.length})`
                  : ''}
              </p>
              {currentYouTubeId && (
                <span
                  title="Putar langsung dari YouTube (butuh internet, mungkin ada iklan). Unduh agar bisa offline & bebas iklan."
                  className="shrink-0 whitespace-nowrap rounded bg-[var(--mimbar-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--mimbar-text-muted)]"
                >
                  YouTube
                </span>
              )}
            </div>
            <p className="truncate text-sm font-medium text-[var(--mimbar-text)]">
              {audioChannel.track
                ? audioChannel.track.fileName
                : 'Belum ada lagu — pilih atau seret file ke sini'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {currentYouTubeId && currentTrack && (
            <button
              type="button"
              disabled={Boolean(currentDownload)}
              title="Unduh audio ke penyimpanan lokal agar bisa diputar offline & bebas iklan"
              onClick={() => void downloadYouTubeTrack(currentYouTubeId, currentTrack.fileName)}
              className="h-9 whitespace-nowrap rounded-lg border border-[var(--mimbar-accent)]/40 bg-[var(--mimbar-accent-soft)] px-2.5 text-xs font-semibold text-[var(--mimbar-accent)] transition-opacity hover:opacity-90 disabled:opacity-70"
            >
              {currentDownload
                ? currentDownload.stage === 'preparing'
                  ? 'Menyiapkan...'
                  : `Mengunduh ${currentDownload.percent}%`
                : '⬇ Unduh Offline'}
            </button>
          )}

          {!hasTrack && (
            <>
              <div className="flex items-center gap-2">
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
                  className="h-1.5 w-24 cursor-pointer accent-[var(--mimbar-accent)]"
                />
                <span className="w-9 text-right text-xs font-medium tabular-nums text-[var(--mimbar-text)]">
                  {audioChannel.volume}%
                </span>
              </div>

              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--mimbar-text)]">
                <input
                  type="checkbox"
                  checked={audioChannel.loop}
                  onChange={(event) => setAudioLoop(event.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--mimbar-accent)]"
                />
                Ulangi
              </label>
            </>
          )}

          {playlist.length > 0 && (
            <button
              type="button"
              onClick={() => setPlaylistOpen((prev) => !prev)}
              className="h-9 whitespace-nowrap rounded-lg border border-[var(--mimbar-border)] px-3 text-xs font-medium text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-surface)] hover:text-[var(--mimbar-text)]"
            >
              {playlistOpen ? 'Tutup daftar' : `Playlist (${playlist.length})`}
            </button>
          )}

          <button
            type="button"
            onClick={() => setYoutubeFormOpen((prev) => !prev)}
            title="Tambah musik dari link YouTube (audio saja)"
            className="h-9 whitespace-nowrap rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3 text-xs font-medium text-[var(--mimbar-text)] transition-colors hover:bg-[var(--mimbar-border)]"
          >
            + YouTube
          </button>

          <button
            type="button"
            onClick={() => void addAudioTracks()}
            className="h-9 whitespace-nowrap rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3 text-xs font-medium text-[var(--mimbar-text)] transition-colors hover:bg-[var(--mimbar-border)]"
          >
            {hasTrack ? 'Tambah lagu' : 'Pilih lagu'}
          </button>
        </div>
      </div>

      {hasTrack && (
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <div className="min-w-52 flex-1">
            <VideoSeekbar
              slotName={audioChannel.track?.fileName ?? 'Musik Latar'}
              currentTime={channelAudioMetrics.currentTime}
              duration={channelAudioMetrics.duration}
              onSeek={seekAudioChannel}
            />
          </div>
          <div className="flex shrink-0 items-center gap-3 pt-1">
            <div className="flex items-center gap-2">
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
                className="h-1.5 w-24 cursor-pointer accent-[var(--mimbar-accent)]"
              />
              <span className="w-9 text-right text-xs font-medium tabular-nums text-[var(--mimbar-text)]">
                {audioChannel.volume}%
              </span>
            </div>

            <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--mimbar-text)]">
              <input
                type="checkbox"
                checked={audioChannel.loop}
                onChange={(event) => setAudioLoop(event.target.checked)}
                className="h-4 w-4 rounded accent-[var(--mimbar-accent)]"
              />
              Ulangi
            </label>
          </div>
        </div>
      )}
    </footer>
  )
}
