import { useEffect, useState } from 'react'
import { AudioDock } from '../features/audio-dock/AudioDock'
import { FilesView } from '../features/files/FilesView'
import { GuideView } from '../features/guide/GuideView'
import { ExternalOutputApp } from '../features/output-view/ExternalOutputApp'
import { OutputView } from '../features/output-view/OutputView'
import { PresetsView } from '../features/presets/PresetsView'
import { SettingsView } from '../features/settings/SettingsView'
import { SplashScreen } from '../features/splash/SplashScreen'
import { StageBoard } from '../features/stage-board/StageBoard'
import { useHotkeys } from '../hooks/use-hotkeys'
import { useStageStore } from '../store/stage.store'

type NavTab = 'panggung' | 'preset' | 'file' | 'pengaturan' | 'panduan'

function isExternalOutputMode(): boolean {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('mode') === 'output'
}

export function App() {
  if (isExternalOutputMode()) {
    return <ExternalOutputApp />
  }
  return <ControlApp />
}

function ControlApp() {
  useHotkeys()

  const [activeTab, setActiveTab] = useState<NavTab>('panggung')
  const [showSplash, setShowSplash] = useState(true)
  const blankFreezeEnabled = useStageStore((state) => state.show.features.blankFreeze)
  const dto = useStageStore((state) => state.dto)
  const targetDisplayId = useStageStore((state) => state.targetDisplayId)
  const errorMessage = useStageStore((state) => state.errorMessage)
  const clearError = useStageStore((state) => state.clearError)
  const missingFilesWarning = useStageStore((state) => state.missingFilesWarning)
  const clearMissingFilesWarning = useStageStore((state) => state.clearMissingFilesWarning)
  const openOutput = useStageStore((state) => state.openOutput)
  const closeOutput = useStageStore((state) => state.closeOutput)
  const refreshDisplays = useStageStore((state) => state.refreshDisplays)
  const handleDisplaysChanged = useStageStore((state) => state.handleDisplaysChanged)
  const refreshDesktopWallpaper = useStageStore((state) => state.refreshDesktopWallpaper)
  const handleRemoteCommand = useStageStore((state) => state.handleRemoteCommand)

  // Cegah Electron membuka file yang dilepas di luar kartu slot (navigasi ke file:// ).
  useEffect(() => {
    const block = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes('Files')) event.preventDefault()
    }
    window.addEventListener('dragover', block)
    window.addEventListener('drop', block)
    return () => {
      window.removeEventListener('dragover', block)
      window.removeEventListener('drop', block)
    }
  }, [])

  useEffect(() => {
    void refreshDisplays()
    void refreshDesktopWallpaper()
    if (!window.mimbarApi) return

    const unsubDisplays = window.mimbarApi.onDisplaysChanged((displays) => {
      void handleDisplaysChanged(displays, true)
    })
    const unsubRemote = window.mimbarApi.onRemoteAction((cmd) => {
      void handleRemoteCommand(cmd)
    })
    const unsubClosed = window.mimbarApi.onOutputClosedByUser(() => {
      void closeOutput()
    })

    return () => {
      unsubDisplays()
      unsubRemote()
      unsubClosed()
    }
  }, [
    closeOutput,
    handleDisplaysChanged,
    handleRemoteCommand,
    refreshDesktopWallpaper,
    refreshDisplays,
  ])

  const activeCount = dto.slots.filter((slot) => slot.active).length

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--mimbar-bg)] text-[var(--mimbar-text)]">
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
      {/* Bilah samping tipis di kiri */}
      <aside
        aria-label="Navigasi utama"
        className="flex w-44 shrink-0 flex-col border-r border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] p-3"
      >
        <div className="px-2.5 py-2">
          <h1 className="text-base font-bold tracking-tight text-[var(--mimbar-text)]">MIMBAR</h1>
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--mimbar-text-muted)]">
            Multimedia Interaktif Manajemen Bahan Acara Resmi
          </p>
        </div>

        <nav className="mt-4 flex flex-col gap-1">
          <NavButton
            label="Panggung"
            active={activeTab === 'panggung'}
            onClick={() => setActiveTab('panggung')}
          />
          <NavButton
            label="Preset"
            active={activeTab === 'preset'}
            onClick={() => setActiveTab('preset')}
          />
          <NavButton
            label="File Unduhan"
            active={activeTab === 'file'}
            onClick={() => setActiveTab('file')}
          />
          <NavButton
            label="Pengaturan"
            active={activeTab === 'pengaturan'}
            onClick={() => setActiveTab('pengaturan')}
          />
          <NavButton
            label="Cara Penggunaan"
            active={activeTab === 'panduan'}
            onClick={() => setActiveTab('panduan')}
          />
        </nav>

        <div className="mt-auto rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-3 text-[11px] leading-relaxed text-[var(--mimbar-text-muted)]">
          <p className="font-semibold text-[var(--mimbar-text)]">Pintasan cepat</p>
          <p className="mt-1">1–6: Toggle slot</p>
          <p>N: Musik latar</p>
          <p>← / →: Halaman PDF</p>
          <p>↑ / ↓: Volume slot</p>
          <p>F / Esc: Output</p>
          {blankFreezeEnabled && <p>B / Z: Blank / Freeze</p>}
        </div>
      </aside>

      {/* Area utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-6 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--mimbar-text)]">
              {activeTab === 'panggung'
                ? 'Papan Kontrol Panggung'
                : activeTab === 'preset'
                  ? 'Preset Acara'
                  : activeTab === 'file'
                    ? 'File Unduhan'
                    : activeTab === 'pengaturan'
                      ? 'Pengaturan'
                      : 'Cara Penggunaan'}
            </h2>
            <p className="text-xs text-[var(--mimbar-text-muted)]">
              {activeCount === 0
                ? 'Belum ada slot aktif'
                : `${activeCount} slot sedang tayang di layar`}
            </p>
          </div>

          {dto.outputOpen && targetDisplayId !== null ? (
            <button
              type="button"
              onClick={() => void closeOutput()}
              className="rounded-xl bg-[var(--mimbar-text)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
            >
              Tutup output eksternal (F)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void openOutput()}
              className="rounded-xl bg-[var(--mimbar-accent)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
            >
              Tampilkan output (F)
            </button>
          )}
        </header>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-[var(--mimbar-border)] bg-[var(--mimbar-accent-soft)] px-6 py-2.5 text-xs text-[var(--mimbar-text)]"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={clearError}
              className="rounded px-2 py-0.5 font-medium hover:bg-[var(--mimbar-card)]"
            >
              Tutup
            </button>
          </div>
        )}

        {activeTab !== 'preset' && missingFilesWarning.length > 0 && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-[var(--mimbar-border)] bg-[var(--mimbar-accent-soft)] px-6 py-2.5 text-xs text-[var(--mimbar-text)]"
          >
            <span>Sebagian file preset tidak ditemukan: {missingFilesWarning.join(', ')}</span>
            <button
              type="button"
              onClick={clearMissingFilesWarning}
              className="rounded px-2 py-0.5 font-medium hover:bg-[var(--mimbar-card)]"
            >
              Tutup
            </button>
          </div>
        )}

        {activeTab === 'panggung' && (
          <>
            <StageBoard onEditRundown={() => setActiveTab('preset')} />
            <AudioDock />
          </>
        )}

        {activeTab === 'preset' && <PresetsView onLoaded={() => setActiveTab('panggung')} />}

        {activeTab === 'file' && <FilesView />}

        {activeTab === 'pengaturan' && <SettingsView />}

        {activeTab === 'panduan' && <GuideView onNavigate={(tab) => setActiveTab(tab)} />}
      </div>

      <OutputView />
    </div>
  )
}

function NavButton({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
        active
          ? 'bg-[var(--mimbar-card)] text-[var(--mimbar-text)] shadow-xs'
          : 'text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-card)]/60 hover:text-[var(--mimbar-text)]'
      }`}
    >
      {label}
    </button>
  )
}
