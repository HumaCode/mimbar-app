import type { CSSProperties } from 'react'
import type { ShowFeatures, TickerSpeed } from '../../store/show-state'
import { useStageStore } from '../../store/stage.store'
import { useDraft } from '../show-controls/ShowControlsPanel'

/** Editor isi teks berjalan, langsung di Pengaturan, lengkap dengan pratinjau gerak. */
function TickerSettingsEditor() {
  const show = useStageStore((state) => state.show)
  const setTickerText = useStageStore((state) => state.setTickerText)
  const setTickerSpeed = useStageStore((state) => state.setTickerSpeed)
  const setTickerVisible = useStageStore((state) => state.setTickerVisible)
  const [draft, setDraft] = useDraft(show.tickerText)
  const previewText = draft.trim()
  const live = show.tickerVisible && Boolean(show.tickerText.trim())
  const previewSeconds = Math.max(
    6,
    previewText.length / { slow: 4, normal: 7, fast: 11 }[show.tickerSpeed],
  )

  return (
    <div className="mt-3 space-y-2.5">
      <label className="block text-[11px] font-medium text-[var(--mimbar-text)]">
        Isi teks berjalan
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => setTickerText(draft)}
          rows={2}
          maxLength={500}
          placeholder="Mis. Selamat datang di Seminar Nasional 2026 • Mohon ponsel dalam mode senyap • Sesi tanya jawab pukul 11.00"
          className="mt-1 w-full resize-y rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2.5 py-2 text-xs font-normal outline-none focus:border-[var(--mimbar-accent)]"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-[11px] text-[var(--mimbar-text-muted)]">
          Kecepatan
          <select
            value={show.tickerSpeed}
            onChange={(event) => setTickerSpeed(event.target.value as TickerSpeed)}
            className="rounded-md border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-1.5 py-1 text-[11px]"
          >
            <option value="slow">Lambat</option>
            <option value="normal">Sedang</option>
            <option value="fast">Cepat</option>
          </select>
        </label>
        <span className="text-[11px] text-[var(--mimbar-text-muted)]">{draft.length}/500</span>
        <div className="ml-auto flex gap-2">
          {live && (
            <button
              type="button"
              onClick={() => setTickerVisible(false)}
              className="cursor-pointer rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2.5 py-1.5 text-[11px] font-medium hover:bg-[var(--mimbar-surface)]"
            >
              Sembunyikan dari output
            </button>
          )}
          <button
            type="button"
            disabled={!previewText}
            onClick={() => {
              setTickerText(draft)
              setTickerVisible(true)
            }}
            className="cursor-pointer rounded-lg bg-[var(--mimbar-accent)] px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {live ? 'Perbarui di output' : 'Simpan & tayangkan'}
          </button>
        </div>
      </div>

      <div>
        <p className="mb-1 text-[11px] text-[var(--mimbar-text-muted)]">
          Pratinjau {live ? '— sedang tayang di output' : '— belum ditayangkan'}
        </p>
        <div
          className="mimbar-ticker relative overflow-hidden rounded-lg"
          style={{ padding: '6px 0' }}
        >
          {previewText ? (
            <div
              key={`${previewText}-${show.tickerSpeed}`}
              className="mimbar-ticker__track"
              style={{ fontSize: 13, '--ticker-duration': `${previewSeconds}s` } as CSSProperties}
            >
              {previewText}
            </div>
          ) : (
            <p className="px-3 text-[11px] text-white/60">
              Tulis teks di atas untuk melihat pratinjau.
            </p>
          )}
        </div>
      </div>
      <p className="text-[11px] text-[var(--mimbar-text-muted)]">
        Teks juga bisa diubah dan ditayangkan/disembunyikan dari kartu "Teks Berjalan" di halaman
        Panggung.
      </p>
    </div>
  )
}

const FEATURES: Array<{ key: keyof ShowFeatures; title: string; description: string }> = [
  {
    key: 'blankFreeze',
    title: 'Layar Darurat: Blank & Freeze',
    description:
      'Tombol B menutup output seketika, tombol Z membekukan output selagi Anda mengganti materi.',
  },
  {
    key: 'speakerTimer',
    title: 'Timer Pembicara',
    description:
      'Hitung mundur waktu bicara di Papan Kontrol, dengan opsi tampil di output dan tanda "Waktu habis".',
  },
  {
    key: 'countdown',
    title: 'Hitung Mundur di Output',
    description:
      'Tampilkan hitung mundur besar di layar, mis. "Sesi berikutnya dimulai dalam 05:00".',
  },
  {
    key: 'ticker',
    title: 'Teks Berjalan',
    description: 'Teks pengumuman yang bergerak di bagian bawah layar output.',
  },
]

export function ShowFeaturesSettings() {
  const show = useStageStore((state) => state.show)
  const setShowFeature = useStageStore((state) => state.setShowFeature)
  const setBlankMode = useStageStore((state) => state.setBlankMode)

  return (
    <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
      <h3 className="text-sm font-semibold">Fitur Tayangan (Opsional)</h3>
      <p className="mt-1 text-xs text-[var(--mimbar-text-muted)]">
        Aktifkan hanya yang Anda perlukan. Kontrolnya akan muncul di atas daftar slot pada halaman
        Panggung.
      </p>

      <ul className="mt-4 space-y-2.5">
        {FEATURES.map((feature) => {
          const enabled = show.features[feature.key]
          return (
            <li
              key={feature.key}
              className="flex items-start justify-between gap-4 rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[var(--mimbar-text)]">{feature.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--mimbar-text-muted)]">
                  {feature.description}
                </p>
                {feature.key === 'ticker' && enabled && <TickerSettingsEditor />}
                {feature.key === 'blankFreeze' && enabled && (
                  <label className="mt-2 flex items-center gap-2 text-[11px] text-[var(--mimbar-text-muted)]">
                    Saat Blank tampilkan:
                    <select
                      value={show.blankMode}
                      onChange={(event) =>
                        setBlankMode(event.target.value === 'background' ? 'background' : 'black')
                      }
                      className="rounded-md border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-1.5 py-0.5 text-[11px]"
                    >
                      <option value="black">Layar hitam</option>
                      <option value="background">Latar / banner output</option>
                    </select>
                  </label>
                )}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={feature.title}
                onClick={() => setShowFeature(feature.key, !enabled)}
                className={`relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                  enabled ? 'bg-[var(--mimbar-accent)]' : 'bg-[var(--mimbar-border)]'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    enabled ? 'translate-x-5' : ''
                  }`}
                />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
