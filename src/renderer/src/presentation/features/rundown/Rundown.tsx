import { useState } from 'react'
import { useStageStore } from '../../store/stage.store'
import type { RundownItem } from '../../store/rundown-state'

const inputClass =
  'w-full rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] px-2.5 py-1.5 text-xs text-[var(--mimbar-text)] outline-none focus:border-[var(--mimbar-accent)]'
const ghostBtn =
  'rounded-lg border border-[var(--mimbar-border)] px-2.5 py-1 text-xs font-medium text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-surface)] hover:text-[var(--mimbar-text)] disabled:opacity-40'
const primaryBtn =
  'rounded-lg bg-[var(--mimbar-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45'

/** Bar ringkas di Panggung: sesi berjalan, sesi berikutnya, dan tombol maju/mundur. */
export function RundownBar({ onEdit }: { onEdit?: () => void }) {
  const rundown = useStageStore((state) => state.rundown)
  const next = useStageStore((state) => state.nextRundownItem)
  const previous = useStageStore((state) => state.previousRundownItem)
  const { items, currentIndex } = rundown
  if (items.length === 0) return null

  const current = currentIndex >= 0 ? items[currentIndex] : undefined
  const upcoming = items[currentIndex + 1]

  return (
    <div
      aria-label="Rundown acara"
      className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-4 py-3"
    >
      <span className="rounded-md bg-[var(--mimbar-accent-soft)] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[var(--mimbar-accent)] uppercase">
        Rundown{' '}
        {currentIndex >= 0 ? `${currentIndex + 1}/${items.length}` : `· ${items.length} sesi`}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--mimbar-text)]">
          {current ? current.title : 'Belum dimulai'}
        </p>
        <p className="truncate text-xs text-[var(--mimbar-text-muted)]">
          {current?.note ? `${current.note} · ` : ''}
          Berikutnya: {upcoming ? upcoming.title : '— (sesi terakhir)'}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={ghostBtn}
          disabled={currentIndex <= 0}
          onClick={() => void previous()}
        >
          ‹ Sebelumnya
        </button>
        <button
          type="button"
          className={primaryBtn}
          disabled={!upcoming}
          onClick={() => void next()}
        >
          {currentIndex < 0 ? 'Mulai ›' : 'Sesi berikutnya ›'}
        </button>
        {onEdit && (
          <button type="button" className={ghostBtn} onClick={onEdit}>
            Ubah
          </button>
        )}
      </div>
    </div>
  )
}

/** Editor rundown di menu Preset. */
export function RundownEditor() {
  const rundown = useStageStore((state) => state.rundown)
  const presets = useStageStore((state) => state.presets)
  const addItem = useStageStore((state) => state.addRundownItem)
  const clearRundown = useStageStore((state) => state.clearRundown)
  const stopRundown = useStageStore((state) => state.stopRundown)

  const [title, setTitle] = useState('')
  const [presetId, setPresetId] = useState('')
  const [duration, setDuration] = useState('')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const chosen = presets.find((preset) => preset.id === presetId)
    const finalTitle = title.trim() || chosen?.name || ''
    if (!finalTitle) return
    addItem({
      title: finalTitle,
      presetId: presetId || null,
      durationMin: duration ? Number(duration) : null,
    })
    setTitle('')
    setPresetId('')
    setDuration('')
  }

  return (
    <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--mimbar-text)]">Rundown Acara</h3>
          <p className="mt-0.5 text-xs text-[var(--mimbar-text-muted)]">
            Susun urutan sesi. Saat pindah sesi, preset-nya dimuat otomatis dan durasinya menyetel
            timer pembicara. Bisa juga dikendalikan dari remote HP.
          </p>
        </div>
        {rundown.items.length > 0 && (
          <div className="flex gap-2">
            {rundown.currentIndex >= 0 && (
              <button type="button" className={ghostBtn} onClick={stopRundown}>
                Hentikan
              </button>
            )}
            <button
              type="button"
              className={ghostBtn}
              onClick={() => {
                if (window.confirm('Hapus seluruh rundown?')) clearRundown()
              }}
            >
              Kosongkan
            </button>
          </div>
        )}
      </div>

      <form
        onSubmit={submit}
        className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_90px_auto]"
      >
        <input
          aria-label="Judul sesi"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Judul sesi, mis. Sambutan Bupati"
          className={inputClass}
        />
        <select
          aria-label="Preset sesi"
          value={presetId}
          onChange={(event) => setPresetId(event.target.value)}
          className={inputClass}
        >
          <option value="">Tanpa preset</option>
          {presets.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.name}
            </option>
          ))}
        </select>
        <input
          aria-label="Durasi (menit)"
          type="number"
          min={1}
          max={300}
          value={duration}
          onChange={(event) => setDuration(event.target.value)}
          placeholder="Menit"
          className={inputClass}
        />
        <button type="submit" className={primaryBtn} disabled={!title.trim() && !presetId}>
          + Tambah sesi
        </button>
      </form>

      {rundown.items.length === 0 ? (
        <p className="mt-4 text-xs text-[var(--mimbar-text-muted)]">
          Belum ada sesi. Contoh: Pembukaan → Sambutan → Paparan Materi → Tanya Jawab → Penutup.
        </p>
      ) : (
        <ol className="mt-4 space-y-2">
          {rundown.items.map((item, index) => (
            <RundownRow
              key={item.id}
              item={item}
              index={index}
              total={rundown.items.length}
              active={index === rundown.currentIndex}
            />
          ))}
        </ol>
      )}
    </div>
  )
}

function RundownRow({
  item,
  index,
  total,
  active,
}: {
  item: RundownItem
  index: number
  total: number
  active: boolean
}) {
  const presets = useStageStore((state) => state.presets)
  const update = useStageStore((state) => state.updateRundownItem)
  const remove = useStageStore((state) => state.removeRundownItem)
  const move = useStageStore((state) => state.moveRundownItem)
  const goTo = useStageStore((state) => state.goToRundownItem)
  const [editing, setEditing] = useState(false)

  const presetName = item.presetId
    ? (presets.find((preset) => preset.id === item.presetId)?.name ?? 'Preset tidak ditemukan')
    : 'Tanpa preset'

  return (
    <li
      className={`rounded-xl border px-3 py-2.5 ${
        active
          ? 'border-[var(--mimbar-accent)] bg-[var(--mimbar-accent-soft)]'
          : 'border-[var(--mimbar-border)]'
      }`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
            active
              ? 'bg-[var(--mimbar-accent)] text-white'
              : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text-muted)]'
          }`}
        >
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-[var(--mimbar-text)]">
            {item.title}
            {active && (
              <span className="ml-2 text-[10px] font-bold text-[var(--mimbar-accent)] uppercase">
                ● Berjalan
              </span>
            )}
          </p>
          <p className="truncate text-xs text-[var(--mimbar-text-muted)]">
            {presetName}
            {item.durationMin ? ` · ${item.durationMin} menit` : ''}
            {item.note ? ` · ${item.note}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className={ghostBtn}
            aria-label="Naikkan"
            disabled={index === 0}
            onClick={() => move(item.id, -1)}
          >
            ↑
          </button>
          <button
            type="button"
            className={ghostBtn}
            aria-label="Turunkan"
            disabled={index === total - 1}
            onClick={() => move(item.id, 1)}
          >
            ↓
          </button>
          <button type="button" className={ghostBtn} onClick={() => setEditing((v) => !v)}>
            {editing ? 'Selesai' : 'Ubah'}
          </button>
          <button type="button" className={ghostBtn} onClick={() => remove(item.id)}>
            Hapus
          </button>
          <button type="button" className={primaryBtn} onClick={() => void goTo(index)}>
            {active ? 'Muat ulang' : 'Mulai sesi'}
          </button>
        </div>
      </div>

      {editing && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_90px]">
          <input
            aria-label="Judul sesi"
            defaultValue={item.title}
            onBlur={(event) => update(item.id, { title: event.target.value })}
            className={inputClass}
          />
          <select
            aria-label="Preset sesi"
            value={item.presetId ?? ''}
            onChange={(event) => update(item.id, { presetId: event.target.value || null })}
            className={inputClass}
          >
            <option value="">Tanpa preset</option>
            {presets.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
          <input
            aria-label="Durasi (menit)"
            type="number"
            min={1}
            max={300}
            defaultValue={item.durationMin ?? ''}
            placeholder="Menit"
            onBlur={(event) =>
              update(item.id, {
                durationMin: event.target.value ? Number(event.target.value) : null,
              })
            }
            className={inputClass}
          />
          <input
            aria-label="Catatan operator"
            defaultValue={item.note}
            placeholder="Catatan operator (tidak tampil di proyektor)"
            onBlur={(event) => update(item.id, { note: event.target.value })}
            className={`${inputClass} sm:col-span-3`}
          />
        </div>
      )}
    </li>
  )
}
