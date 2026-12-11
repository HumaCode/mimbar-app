import { useEffect, useState } from 'react'
import { useStageStore } from '../../store/stage.store'
import { OutputBackdrop } from '../../components/OutputBackdrop'
import { useFileDrop } from '../../hooks/use-file-drop'
import { RemoteQrCode } from './RemoteQrCode'
import { ShowFeaturesSettings } from './ShowFeaturesSettings'

export function SettingsView() {
  const [refreshingDisplays, setRefreshingDisplays] = useState(false)
  const [displayStatusNote, setDisplayStatusNote] = useState<string | null>(null)
  const [refreshingAudio, setRefreshingAudio] = useState(false)
  const [audioStatusNote, setAudioStatusNote] = useState<string | null>(null)
  const [refreshingWallpaper, setRefreshingWallpaper] = useState(false)
  const [wallpaperStatusNote, setWallpaperStatusNote] = useState<string | null>(null)
  const [appVersion, setAppVersion] = useState<string | null>(null)
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null)
  const [selectedQrUrl, setSelectedQrUrl] = useState<string | null>(null)
  const setDroppedBackground = useStageStore((state) => state.setDroppedBackground)
  const backgroundDrop = useFileDrop((files) => {
    setWallpaperStatusNote(null)
    void setDroppedBackground(files[0]).then((ok) => {
      if (ok) setWallpaperStatusNote(`Latar output diganti ke "${files[0].name}".`)
    })
  })

  const dto = useStageStore((state) => state.dto)
  const displays = useStageStore((state) => state.displays)
  const targetDisplayId = useStageStore((state) => state.targetDisplayId)
  const audioDevices = useStageStore((state) => state.audioDevices)
  const channelAudioDeviceId = useStageStore((state) => state.channelAudioDeviceId)
  const remoteStatus = useStageStore((state) => state.remoteStatus)
  // QR default: alamat LAN pertama (127.0.0.1 tidak bisa dibuka dari HP).
  const qrUrl =
    selectedQrUrl && remoteStatus.urls.includes(selectedQrUrl)
      ? selectedQrUrl
      : (remoteStatus.urls.find((url) => !url.includes('://127.0.0.1')) ?? null)
  const customBackgroundUrl = useStageStore((state) => state.customBackgroundUrl)

  const setTargetDisplayId = useStageStore((state) => state.setTargetDisplayId)
  const refreshDisplays = useStageStore((state) => state.refreshDisplays)
  const refreshDesktopWallpaper = useStageStore((state) => state.refreshDesktopWallpaper)
  const pickCustomBackground = useStageStore((state) => state.pickCustomBackground)
  const clearOutputBackground = useStageStore((state) => state.clearOutputBackground)
  const refreshAudioDevices = useStageStore((state) => state.refreshAudioDevices)
  const setSlotAudioDevice = useStageStore((state) => state.setSlotAudioDevice)
  const setChannelAudioDevice = useStageStore((state) => state.setChannelAudioDevice)
  const startRemoteServer = useStageStore((state) => state.startRemoteServer)
  const stopRemoteServer = useStageStore((state) => state.stopRemoteServer)
  const refreshRemoteStatus = useStageStore((state) => state.refreshRemoteStatus)

  const isElectron = typeof window !== 'undefined' && Boolean(window.mimbarApi)

  useEffect(() => {
    void refreshDisplays()
    void refreshAudioDevices()
    void refreshRemoteStatus()
    if (window.mimbarApi) {
      void window.mimbarApi
        .getAppVersion()
        .then((version) => setAppVersion(version))
        .catch(() => {})
    }
  }, [refreshAudioDevices, refreshDisplays, refreshRemoteStatus])

  return (
    <section aria-label="Pengaturan" className="flex-1 overflow-y-auto p-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        {/* Pengaturan Layar Output / Multi-Monitor */}
        <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Layar Output (Multi-Monitor)</h3>
              <p className="mt-1 text-xs text-[var(--mimbar-text-muted)]">
                Pilih monitor tujuan saat menekan &ldquo;Tampilkan output&rdquo;.
              </p>
            </div>
            <button
              type="button"
              disabled={refreshingDisplays || !isElectron}
              onClick={() => {
                setRefreshingDisplays(true)
                void refreshDisplays().finally(() => {
                  setRefreshingDisplays(false)
                  const count = useStageStore.getState().displays.length
                  setDisplayStatusNote(`Daftar layar diperbarui (${count} layar terdeteksi).`)
                })
              }}
              className="cursor-pointer rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3 py-1.5 text-xs font-medium transition-transform hover:bg-[var(--mimbar-border)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {refreshingDisplays ? 'Memuat...' : 'Muat ulang layar'}
            </button>
          </div>

          <div className="mt-4">
            <select
              aria-label="Monitor tujuan output"
              value={targetDisplayId === null ? 'overlay' : String(targetDisplayId)}
              onChange={(event) => {
                const val = event.target.value
                setTargetDisplayId(val === 'overlay' ? null : Number(val))
              }}
              className="w-full rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] px-3.5 py-2 text-sm text-[var(--mimbar-text)] outline-none focus:border-[var(--mimbar-accent)]"
            >
              <option value="overlay">Layar yang sama (Fullscreen Overlay)</option>
              {displays.map((display) => (
                <option key={display.id} value={String(display.id)}>
                  {display.label} ({display.bounds.width}×{display.bounds.height}
                  {display.isPrimary ? ' · Utama' : ' · Monitor Kedua'})
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-[var(--mimbar-text-muted)]">
              {!isElectron
                ? 'Mode pratinjau browser: deteksi multi-monitor hanya tersedia di jendela aplikasi Electron.'
                : (displayStatusNote ?? `${displays.length} layar terdeteksi saat ini.`)}
            </p>
          </div>
        </div>

        <ShowFeaturesSettings />

        {/* Latar Belakang Output saat slot kosong */}
        <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Latar Belakang Output (Saat Slot Kosong)</h3>
              <p className="mt-1 text-xs text-[var(--mimbar-text-muted)]">
                Otomatis menampilkan wallpaper desktop saat slot yang tayang belum diisi materi.
                Bisa diganti gambar atau video banner bergerak (MP4/WebM, diputar berulang tanpa
                suara).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setWallpaperStatusNote(null)
                  void pickCustomBackground()
                }}
                className="cursor-pointer rounded-lg bg-[var(--mimbar-accent)] px-3 py-1.5 text-xs font-medium text-white transition-transform hover:opacity-90 active:scale-95"
              >
                Pilih gambar / video latar
              </button>
              <button
                type="button"
                disabled={!isElectron || refreshingWallpaper}
                onClick={() => {
                  setRefreshingWallpaper(true)
                  setWallpaperStatusNote(null)
                  void refreshDesktopWallpaper(true)
                    .then((found) => {
                      setWallpaperStatusNote(
                        found
                          ? 'Wallpaper desktop berhasil dimuat ulang.'
                          : 'Wallpaper desktop tidak terdeteksi di sistem.',
                      )
                    })
                    .finally(() => {
                      setRefreshingWallpaper(false)
                    })
                }}
                className="cursor-pointer rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3 py-1.5 text-xs font-medium transition-transform hover:bg-[var(--mimbar-border)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {refreshingWallpaper ? 'Memuat...' : 'Muat ulang wallpaper'}
              </button>
              <button
                type="button"
                disabled={!dto.desktopBackgroundUrl && !customBackgroundUrl}
                onClick={() => {
                  clearOutputBackground()
                  setWallpaperStatusNote('Latar belakang output direset ke tampilan default.')
                }}
                className="cursor-pointer rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] px-3 py-1.5 text-xs font-medium text-[var(--mimbar-text-muted)] transition-transform hover:bg-[var(--mimbar-border)] hover:text-[var(--mimbar-text)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Reset
              </button>
            </div>
          </div>

          {wallpaperStatusNote && (
            <p className="mt-2.5 text-xs text-[var(--mimbar-text-muted)]">{wallpaperStatusNote}</p>
          )}

          <div
            {...backgroundDrop.dropProps}
            className={`relative mt-4 overflow-hidden rounded-xl border bg-[var(--mimbar-bg)] transition-colors ${
              backgroundDrop.dragging
                ? 'border-2 border-dashed border-[var(--mimbar-accent)]'
                : 'border-[var(--mimbar-border)]'
            }`}
          >
            {backgroundDrop.dragging && (
              <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 bg-[var(--mimbar-accent-soft)]/90 text-center">
                <span className="text-sm font-semibold text-[var(--mimbar-text)]">
                  Lepas untuk menjadikan latar output
                </span>
                <span className="text-[11px] text-[var(--mimbar-text-muted)]">
                  Gambar atau video banner (MP4/WebM)
                </span>
              </div>
            )}
            {dto.desktopBackgroundUrl ? (
              <OutputBackdrop
                src={dto.desktopBackgroundUrl}
                alt="Pratinjau latar belakang output"
                className="h-36 w-full object-cover"
              />
            ) : (
              <div className="flex h-24 items-center justify-center text-xs text-[var(--mimbar-text-muted)]">
                Wallpaper desktop tidak terdeteksi — pilih atau seret gambar/video latar ke sini.
              </div>
            )}
          </div>
        </div>

        {/* Kontrol Jarak Jauh dari HP (WebSocket) */}
        <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Kontrol Jarak Jauh dari HP (Wi-Fi / LAN)</h3>
              <p className="mt-1 text-xs text-[var(--mimbar-text-muted)]">
                Buka alamat di bawah pada browser HP yang terhubung ke jaringan Wi-Fi yang sama.
              </p>
            </div>

            {remoteStatus.running ? (
              <button
                type="button"
                onClick={() => void stopRemoteServer()}
                className="cursor-pointer rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-4 py-2 text-xs font-semibold transition-transform hover:bg-[var(--mimbar-border)] active:scale-95"
              >
                Matikan Remote
              </button>
            ) : (
              <button
                type="button"
                disabled={!isElectron}
                onClick={() => void startRemoteServer(4120)}
                className="cursor-pointer rounded-xl bg-[var(--mimbar-accent)] px-4 py-2 text-xs font-semibold text-white transition-transform hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Aktifkan Remote
              </button>
            )}
          </div>

          {!isElectron && (
            <p className="mt-3 text-xs text-[var(--mimbar-text-muted)]">
              Mode pratinjau browser: server remote HP hanya dapat dijalankan dari jendela aplikasi
              desktop Electron.
            </p>
          )}

          {remoteStatus.running && (
            <div className="mt-4 rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-3.5 text-xs">
              <p className="font-medium text-[var(--mimbar-text)]">
                Server aktif pada port {remoteStatus.port} ({remoteStatus.connectedClients}{' '}
                perangkat terhubung)
              </p>
              <div className="mt-3 flex flex-wrap items-start gap-4">
                {qrUrl && <RemoteQrCode url={qrUrl} />}
                <ul className="min-w-0 flex-1 space-y-1.5 text-[var(--mimbar-text-muted)]">
                  {remoteStatus.urls.map((url) => (
                    <li key={url} className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        title="Tampilkan QR untuk alamat ini"
                        onClick={() => setSelectedQrUrl(url)}
                        className={`cursor-pointer break-all rounded px-1 text-left font-mono text-xs text-[var(--mimbar-accent)] hover:underline ${
                          url === qrUrl ? 'bg-[var(--mimbar-accent-soft)]' : ''
                        }`}
                      >
                        {url}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(url).then(() => {
                            setCopiedUrl(url)
                            window.setTimeout(() => {
                              setCopiedUrl((prev) => (prev === url ? null : prev))
                            }, 1500)
                          })
                        }}
                        className="cursor-pointer rounded-md border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--mimbar-text)] hover:bg-[var(--mimbar-surface)]"
                      >
                        {copiedUrl === url ? 'Tersalin' : 'Salin'}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-3 text-[11px] text-[var(--mimbar-text-muted)]">
                Klik alamat lain untuk mengganti QR jika laptop terhubung ke lebih dari satu
                jaringan.
              </p>
            </div>
          )}
        </div>

        {/* Pemilihan Perangkat Keluaran Audio per Slot */}
        <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Perangkat Keluaran Audio</h3>
              <p className="mt-1 text-xs text-[var(--mimbar-text-muted)]">
                Arahkan audio tiap slot dan musik latar ke perangkat keluaran tertentu.
              </p>
            </div>
            <button
              type="button"
              disabled={refreshingAudio}
              onClick={() => {
                setRefreshingAudio(true)
                void refreshAudioDevices().finally(() => {
                  setRefreshingAudio(false)
                  const count = useStageStore.getState().audioDevices.length
                  setAudioStatusNote(`Daftar audio diperbarui (${count} perangkat ditemukan).`)
                })
              }}
              className="cursor-pointer rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-3 py-1.5 text-xs font-medium transition-transform hover:bg-[var(--mimbar-border)] active:scale-95 disabled:opacity-50"
            >
              {refreshingAudio ? 'Menyegarkan...' : 'Segarkan audio'}
            </button>
          </div>
          {audioStatusNote && (
            <p className="mt-2 text-xs text-[var(--mimbar-text-muted)]">{audioStatusNote}</p>
          )}

          <div className="mt-4 space-y-3">
            {dto.slots.map((slot) => (
              <div key={slot.id} className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-[var(--mimbar-text)]">{slot.name}</span>
                <select
                  aria-label={`Perangkat audio ${slot.name}`}
                  value={slot.audioDeviceId ?? ''}
                  onChange={(e) => void setSlotAudioDevice(slot.id, e.target.value || undefined)}
                  className="w-64 rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] px-3 py-1.5 text-xs text-[var(--mimbar-text)]"
                >
                  <option value="">Default Sistem</option>
                  {audioDevices.map((device) => (
                    <option key={device.deviceId} value={device.deviceId}>
                      {device.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--mimbar-border)] pt-3">
              <span className="text-xs font-medium text-[var(--mimbar-text)]">Musik Latar</span>
              <select
                aria-label="Perangkat audio Musik Latar"
                value={channelAudioDeviceId ?? ''}
                onChange={(e) => void setChannelAudioDevice(e.target.value || undefined)}
                className="w-64 rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] px-3 py-1.5 text-xs text-[var(--mimbar-text)]"
              >
                <option value="">Default Sistem</option>
                {audioDevices.map((device) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Info versi aplikasi */}
        {appVersion && (
          <div className="flex items-center justify-between rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-5 py-3.5 text-xs text-[var(--mimbar-text-muted)]">
            <span>MIMBAR — Multimedia Interaktif Manajemen Bahan Acara Resmi</span>
            <span className="rounded-full bg-[var(--mimbar-surface)] px-2.5 py-0.5 font-semibold text-[var(--mimbar-text)]">
              v{appVersion}
            </span>
          </div>
        )}
      </div>
    </section>
  )
}
