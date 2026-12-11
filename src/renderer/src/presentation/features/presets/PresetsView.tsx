import { useEffect, useState } from 'react'
import { useStageStore } from '../../store/stage.store'
import { RundownEditor } from '../rundown/Rundown'

interface PresetsViewProps {
  onLoaded?: () => void
}

export function PresetsView({ onLoaded }: PresetsViewProps) {
  const [presetName, setPresetName] = useState('')
  const presets = useStageStore((state) => state.presets)
  const presetsLoading = useStageStore((state) => state.presetsLoading)
  const missingFilesWarning = useStageStore((state) => state.missingFilesWarning)
  const clearMissingFilesWarning = useStageStore((state) => state.clearMissingFilesWarning)
  const refreshPresets = useStageStore((state) => state.refreshPresets)
  const saveCurrentPreset = useStageStore((state) => state.saveCurrentPreset)
  const loadPresetById = useStageStore((state) => state.loadPresetById)
  const deletePresetById = useStageStore((state) => state.deletePresetById)

  useEffect(() => {
    void refreshPresets()
  }, [refreshPresets])

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = presetName.trim()
    if (!trimmed) return
    await saveCurrentPreset(trimmed)
    setPresetName('')
  }

  return (
    <section aria-label="Preset acara" className="flex-1 overflow-y-auto p-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        {missingFilesWarning.length > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-accent-soft)] p-4 text-xs text-[var(--mimbar-text)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">Sebagian file pada preset tidak ditemukan:</p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[var(--mimbar-text-muted)]">
                  {missingFilesWarning.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={clearMissingFilesWarning}
                className="rounded px-2 py-1 font-medium hover:bg-[var(--mimbar-card)]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => void handleSave(e)}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5"
        >
          <div className="min-w-56 flex-1">
            <label
              htmlFor="preset-name-input"
              className="block text-xs font-medium text-[var(--mimbar-text-muted)]"
            >
              Simpan susunan panggung saat ini sebagai preset
            </label>
            <input
              id="preset-name-input"
              type="text"
              value={presetName}
              onChange={(event) => setPresetName(event.target.value)}
              placeholder="Contoh: Rapat Pleno Pagi"
              className="mt-1.5 w-full rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] px-3.5 py-2 text-sm text-[var(--mimbar-text)] outline-none focus:border-[var(--mimbar-accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={!presetName.trim()}
            className="rounded-xl bg-[var(--mimbar-accent)] px-5 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45"
          >
            Simpan preset
          </button>
        </form>

        <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
          <h3 className="text-sm font-semibold text-[var(--mimbar-text)]">
            Daftar Preset Tersimpan
          </h3>

          {presetsLoading ? (
            <p className="mt-4 text-xs text-[var(--mimbar-text-muted)]">Memuat preset...</p>
          ) : presets.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--mimbar-text-muted)]">
              Belum ada preset tersimpan. Simpan susunan slot di atas untuk dipakai ulang pada acara
              berikutnya.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--mimbar-border)]">
              {presets.map((preset) => (
                <li
                  key={preset.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--mimbar-text)]">{preset.name}</p>
                    <p className="mt-0.5 text-xs text-[var(--mimbar-text-muted)]">
                      {preset.slots.length} slot · Layout {preset.layoutMode ?? 'columns'} ·{' '}
                      {new Date(preset.updatedAt).toLocaleString('id-ID')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void loadPresetById(preset.id).then((ok) => {
                          if (ok) onLoaded?.()
                        })
                      }}
                      className="rounded-lg bg-[var(--mimbar-accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      Muat
                    </button>
                    <button
                      type="button"
                      onClick={() => void deletePresetById(preset.id)}
                      className="rounded-lg border border-[var(--mimbar-border)] px-3 py-1.5 text-xs font-medium text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-surface)] hover:text-[var(--mimbar-text)]"
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <RundownEditor />
      </div>
    </section>
  )
}
