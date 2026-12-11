import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'

export type GuideNavTarget = 'panggung' | 'preset' | 'file' | 'pengaturan'

const kbd =
  'rounded border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--mimbar-text)]'

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className={kbd}>{children}</kbd>
}

/* ------------------------------------------------------------------ */
/* Checklist persiapan acara                                           */
/* ------------------------------------------------------------------ */

const CHECKLIST_KEY = 'mimbar:guide-checklist'

const CHECKLIST: Array<{ id: string; label: string; hint: string; target: GuideNavTarget }> = [
  {
    id: 'materi',
    label: 'Isi slot dengan materi',
    hint: 'Klik, seret file ke kartu, atau tempel link.',
    target: 'panggung',
  },
  {
    id: 'layout',
    label: 'Pilih tata letak output',
    hint: 'Layar Tunggal, Kolom, Grid, atau Sorot Utama.',
    target: 'panggung',
  },
  {
    id: 'proyektor',
    label: 'Sambungkan proyektor (mode Extend)',
    hint: 'Win + P → Extend, lalu pilih layar output.',
    target: 'pengaturan',
  },
  {
    id: 'latar',
    label: 'Atur latar standby (gambar / video banner)',
    hint: 'Tampil saat slot kosong atau siaga.',
    target: 'pengaturan',
  },
  {
    id: 'musik',
    label: 'Siapkan musik latar',
    hint: 'File lokal atau YouTube, unduh offline bila perlu.',
    target: 'panggung',
  },
  {
    id: 'preset',
    label: 'Simpan sebagai preset',
    hint: 'Agar hari-H tinggal klik Muat.',
    target: 'preset',
  },
  {
    id: 'remote',
    label: 'Coba remote dari HP (opsional)',
    hint: 'Aktifkan, lalu pindai QR code.',
    target: 'pengaturan',
  },
]

const TARGET_LABEL: Record<GuideNavTarget, string> = {
  panggung: 'Panggung',
  preset: 'Preset',
  file: 'File Unduhan',
  pengaturan: 'Pengaturan',
}

function readChecklist(): string[] {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

export function SetupChecklist({ onNavigate }: { onNavigate: (tab: GuideNavTarget) => void }) {
  const [done, setDone] = useState<string[]>(readChecklist)

  const toggle = (id: string) => {
    setDone((prev) => {
      const next = prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
      try {
        window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(next))
      } catch {
        // Abaikan
      }
      return next
    })
  }

  const count = CHECKLIST.filter((item) => done.includes(item.id)).length
  const percent = Math.round((count / CHECKLIST.length) * 100)

  return (
    <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex rounded-full bg-[var(--mimbar-accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--mimbar-accent)]">
            Mulai di sini
          </span>
          <h3 className="mt-2 text-sm font-semibold">Checklist Persiapan Acara</h3>
          <p className="mt-0.5 text-xs text-[var(--mimbar-text-muted)]">
            Centang tiap langkah. Progres tersimpan, dan tombol panah membuka menu terkait.
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-[var(--mimbar-accent)] tabular-nums">{percent}%</p>
          <p className="text-[11px] text-[var(--mimbar-text-muted)]">
            {count} dari {CHECKLIST.length} siap
          </p>
        </div>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--mimbar-surface)]">
        <div
          className="h-full rounded-full bg-[var(--mimbar-accent)] transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
        {CHECKLIST.map((item) => {
          const checked = done.includes(item.id)
          return (
            <li
              key={item.id}
              className={`flex items-center gap-3 rounded-xl border p-2.5 transition-colors ${
                checked
                  ? 'border-[var(--mimbar-accent)]/40 bg-[var(--mimbar-accent-soft)]/60'
                  : 'border-[var(--mimbar-border)] bg-[var(--mimbar-bg)]'
              }`}
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(item.id)}
                className={`flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border-2 text-[11px] font-bold text-white transition-colors ${
                  checked
                    ? 'border-[var(--mimbar-accent)] bg-[var(--mimbar-accent)]'
                    : 'border-[var(--mimbar-border)] bg-[var(--mimbar-card)]'
                }`}
              >
                {checked ? '✓' : ''}
              </button>
              <button
                type="button"
                onClick={() => toggle(item.id)}
                className="min-w-0 flex-1 cursor-pointer text-left"
              >
                <p
                  className={`text-xs font-semibold ${checked ? 'text-[var(--mimbar-text-muted)] line-through' : ''}`}
                >
                  {item.label}
                </p>
                <p className="text-[11px] text-[var(--mimbar-text-muted)]">{item.hint}</p>
              </button>
              <button
                type="button"
                title={`Buka ${TARGET_LABEL[item.target]}`}
                onClick={() => onNavigate(item.target)}
                className="shrink-0 cursor-pointer rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2 py-1 text-[11px] font-medium text-[var(--mimbar-accent)] hover:bg-[var(--mimbar-surface)]"
              >
                {TARGET_LABEL[item.target]} →
              </button>
            </li>
          )
        })}
      </ul>
      {count > 0 && (
        <button
          type="button"
          onClick={() => {
            setDone([])
            try {
              window.localStorage.removeItem(CHECKLIST_KEY)
            } catch {
              // Abaikan
            }
          }}
          className="mt-3 cursor-pointer text-[11px] text-[var(--mimbar-text-muted)] underline hover:text-[var(--mimbar-text)]"
        >
          Reset checklist untuk acara berikutnya
        </button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Taman bermain tata letak                                            */
/* ------------------------------------------------------------------ */

type DemoLayout = 'single' | 'columns' | 'grid' | 'spotlight'
type Rect = [number, number, number, number]

const DEMO_LAYOUTS: Array<{ id: DemoLayout; label: string; desc: string }> = [
  { id: 'single', label: 'Layar Tunggal', desc: 'Satu slot penuh; pindah slot dengan crossfade.' },
  { id: 'columns', label: 'Kolom Sejajar', desc: 'Semua slot aktif berdampingan sama lebar.' },
  { id: 'grid', label: 'Grid', desc: 'Slot aktif disusun kotak-kotak merata.' },
  { id: 'spotlight', label: 'Sorot Utama', desc: 'Slot ★ Utama besar, sisanya di samping.' },
]

function demoRects(layout: DemoLayout, count: number): Rect[] {
  if (layout === 'single' || count === 1) return [[0, 0, 100, 100]]
  if (layout === 'columns') {
    const w = 100 / count
    return Array.from({ length: count }, (_, i) => [i * w, 0, w, 100] as Rect)
  }
  if (layout === 'grid') {
    const cols = Math.ceil(Math.sqrt(count))
    const rows = Math.ceil(count / cols)
    return Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / cols)
      const inRow = row === rows - 1 ? count - row * cols : cols
      const w = 100 / inRow
      return [(i % cols) * w, row * (100 / rows), w, 100 / rows] as Rect
    })
  }
  const side = count - 1
  return [
    [0, 0, 66, 100],
    ...Array.from({ length: side }, (_, i) => [66, i * (100 / side), 34, 100 / side] as Rect),
  ]
}

const DEMO_CONTENT = ['PDF', 'Video', 'Gambar', 'PDF', 'Video', 'Gambar']
const DEMO_TONES = ['#4c7c73', '#6b9a91', '#8fb5ad', '#3d655d', '#5a8a80', '#a7c7c0']

export function LayoutPlayground() {
  const [layout, setLayout] = useState<DemoLayout>('spotlight')
  const [count, setCount] = useState(3)
  const rects = demoRects(layout, count)
  const visible = layout === 'single' ? 1 : count

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_260px]">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {DEMO_LAYOUTS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setLayout(option.id)}
              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                layout === option.id
                  ? 'bg-[var(--mimbar-accent)] text-white'
                  : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-border)]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-[var(--mimbar-text-muted)]">
          {DEMO_LAYOUTS.find((option) => option.id === layout)?.desc}
        </p>
        <label className="flex items-center gap-3 text-xs text-[var(--mimbar-text-muted)]">
          Slot tayang
          <input
            type="range"
            min={1}
            max={6}
            value={count}
            onChange={(event) => setCount(Number(event.target.value))}
            className="flex-1 accent-[var(--mimbar-accent)]"
          />
          <span className="w-4 font-semibold text-[var(--mimbar-text)]">{count}</span>
        </label>
        {layout === 'single' && count > 1 && (
          <p className="rounded-lg bg-[var(--mimbar-accent-soft)]/70 px-2.5 py-1.5 text-[11px] text-[var(--mimbar-text)]">
            Di Layar Tunggal hanya slot terpilih yang tampil, walau {count} slot bertanda tayang.
          </p>
        )}
      </div>

      <div>
        <div className="relative aspect-video overflow-hidden rounded-xl border-4 border-[#272724] bg-[#1f3632] shadow-lg">
          {DEMO_CONTENT.map((label, i) => {
            const rect = rects[i]
            const shown = i < visible && rect
            const [x, y, w, h] = rect ?? [50, 50, 0, 0]
            return (
              <div
                key={i}
                className="absolute flex items-center justify-center overflow-hidden rounded-md text-[10px] font-semibold text-white transition-all duration-500 ease-[cubic-bezier(0.65,0,0.35,1)]"
                style={{
                  left: `calc(${x}% + 2px)`,
                  top: `calc(${y}% + 2px)`,
                  width: shown ? `calc(${w}% - 4px)` : 0,
                  height: shown ? `calc(${h}% - 4px)` : 0,
                  opacity: shown ? 1 : 0,
                  background: DEMO_TONES[i],
                }}
              >
                {shown && (
                  <span className="truncate px-1">
                    {layout === 'spotlight' && i === 0 && count > 1 ? '★ ' : ''}
                    Layar {i + 1} · {label}
                  </span>
                )}
              </div>
            )
          })}
        </div>
        <div className="mx-auto h-3 w-5 bg-[#272724]" />
        <div className="mx-auto h-1.5 w-24 rounded-full bg-[#272724]" />
        <p className="mt-1.5 text-center text-[11px] text-[var(--mimbar-text-muted)]">
          Pratinjau layar proyektor
        </p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Simulator fitur tayangan                                            */
/* ------------------------------------------------------------------ */

type SimFeature = 'blank' | 'freeze' | 'timer' | 'countdown' | 'ticker'

const SIM_FEATURES: Array<{ id: SimFeature; label: string; key?: string; desc: string }> = [
  {
    id: 'blank',
    label: 'Blank',
    key: 'B',
    desc: 'Menutup output seketika dengan layar hitam atau latar/banner.',
  },
  {
    id: 'freeze',
    label: 'Freeze',
    key: 'Z',
    desc: 'Output menahan tampilan terakhir; materi di laptop bebas diganti.',
  },
  {
    id: 'timer',
    label: 'Timer Pembicara',
    desc: 'Sisa waktu di pojok kanan atas; merah "WAKTU HABIS" bila lewat.',
  },
  {
    id: 'countdown',
    label: 'Hitung Mundur',
    desc: 'Panel besar di tengah, mis. sebelum acara atau saat jeda.',
  },
  { id: 'ticker', label: 'Teks Berjalan', desc: 'Pengumuman bergerak di bagian bawah.' },
]

const SIM_SLIDES = ['Slide 1 — Pembukaan', 'Slide 2 — Materi Utama', 'Slide 3 — Penutup']

export function ShowFeaturesSimulator({ onOpenSettings }: { onOpenSettings: () => void }) {
  const [active, setActive] = useState<Record<SimFeature, boolean>>({
    blank: false,
    freeze: false,
    timer: true,
    countdown: false,
    ticker: true,
  })
  const [slide, setSlide] = useState(0)
  const [frozenSlide, setFrozenSlide] = useState(0)
  const [seconds, setSeconds] = useState(75)

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => (s <= -15 ? 75 : s - 1)), 1000)
    return () => window.clearInterval(id)
  }, [])

  const toggle = (id: SimFeature) =>
    setActive((prev) => {
      if (id === 'freeze' && !prev.freeze) setFrozenSlide(slide)
      return { ...prev, [id]: !prev[id] }
    })

  const shownSlide = active.freeze ? frozenSlide : slide
  const mm = String(Math.floor(Math.abs(seconds) / 60)).padStart(2, '0')
  const ss = String(Math.abs(seconds) % 60).padStart(2, '0')
  const activeDesc = SIM_FEATURES.filter((feature) => active[feature.id])

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_300px]">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {SIM_FEATURES.map((feature) => (
            <button
              key={feature.id}
              type="button"
              role="switch"
              aria-checked={active[feature.id]}
              onClick={() => toggle(feature.id)}
              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                active[feature.id]
                  ? 'bg-[var(--mimbar-accent)] text-white'
                  : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-border)]'
              }`}
            >
              {feature.label}
              {feature.key && <span className="ml-1 opacity-70">({feature.key})</span>}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--mimbar-text-muted)]">
          Operator ganti slide:
          <button
            type="button"
            onClick={() => setSlide((s) => (s + SIM_SLIDES.length - 1) % SIM_SLIDES.length)}
            className="cursor-pointer rounded-md border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2 py-0.5"
          >
            ‹
          </button>
          <span className="font-medium text-[var(--mimbar-text)]">{SIM_SLIDES[slide]}</span>
          <button
            type="button"
            onClick={() => setSlide((s) => (s + 1) % SIM_SLIDES.length)}
            className="cursor-pointer rounded-md border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2 py-0.5"
          >
            ›
          </button>
        </div>

        <ul className="space-y-1 text-[11px] text-[var(--mimbar-text-muted)]">
          {activeDesc.length === 0 && (
            <li>Nyalakan salah satu fitur di atas untuk melihat efeknya.</li>
          )}
          {activeDesc.map((feature) => (
            <li key={feature.id}>
              <strong className="text-[var(--mimbar-text)]">{feature.label}:</strong> {feature.desc}
            </li>
          ))}
        </ul>

        <p className="rounded-xl border border-[var(--mimbar-accent)]/30 bg-[var(--mimbar-accent-soft)]/70 p-2.5 text-[11px] text-[var(--mimbar-text)]">
          Ini hanya simulasi. Semua fitur tayangan <strong>nonaktif secara default</strong>—nyalakan
          yang Anda perlukan di{' '}
          <button
            type="button"
            onClick={onOpenSettings}
            className="cursor-pointer font-semibold text-[var(--mimbar-accent)] underline"
          >
            Pengaturan → Fitur Tayangan
          </button>
          , lalu kontrolnya muncul di halaman Panggung.
        </p>
      </div>

      <div>
        <div className="relative aspect-video overflow-hidden rounded-xl border-4 border-[#272724] bg-[#f9f8f4] shadow-lg">
          <div className="flex h-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#dceae6] to-[#f9f8f4] p-3 text-center transition-all">
            <p className="text-[9px] tracking-widest text-[var(--mimbar-accent)] uppercase">
              Seminar Nasional
            </p>
            <p key={shownSlide} className="mimbar-fade-in text-sm font-bold text-[#272724]">
              {SIM_SLIDES[shownSlide]}
            </p>
            {active.freeze && slide !== frozenSlide && (
              <p className="text-[9px] text-[var(--mimbar-text-muted)]">
                (laptop sudah di {SIM_SLIDES[slide].split(' —')[0]})
              </p>
            )}
          </div>

          {active.blank && <div className="mimbar-fade-in absolute inset-0 bg-black" />}

          {!active.blank && active.countdown && (
            <div className="mimbar-fade-in absolute inset-0 flex items-center justify-center bg-black/35">
              <div className="rounded-lg bg-[#4c7c73]/95 px-4 py-2 text-center text-white">
                <p className="text-[8px]">Sesi berikutnya dalam</p>
                <p className="font-mono text-xl font-bold tabular-nums">05:00</p>
              </div>
            </div>
          )}

          {!active.blank && active.timer && (
            <div
              className={`absolute top-1.5 right-1.5 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-white ${
                seconds <= 0
                  ? 'mimbar-pulse bg-red-600'
                  : seconds <= 30
                    ? 'bg-amber-600'
                    : 'bg-black/60'
              }`}
            >
              {seconds <= 0 ? 'WAKTU HABIS' : `${mm}:${ss}`}
            </div>
          )}

          {!active.blank && active.ticker && (
            <div className="mimbar-ticker absolute inset-x-0 bottom-0" style={{ padding: '3px 0' }}>
              <div
                className="mimbar-ticker__track"
                style={{ fontSize: 10, '--ticker-duration': '9s' } as CSSProperties}
              >
                Selamat datang di Seminar Nasional 2026 • Mohon ponsel dalam mode senyap
              </div>
            </div>
          )}

          {active.freeze && !active.blank && (
            <span className="absolute top-1.5 left-1.5 rounded bg-sky-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
              ❄ FREEZE
            </span>
          )}
        </div>
        <div className="mx-auto h-3 w-5 bg-[#272724]" />
        <div className="mx-auto h-1.5 w-24 rounded-full bg-[#272724]" />
        <p className="mt-1.5 text-center text-[11px] text-[var(--mimbar-text-muted)]">
          Simulasi layar proyektor
        </p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Pintasan keyboard yang menyala saat ditekan                         */
/* ------------------------------------------------------------------ */

export interface ShortcutItem {
  keys: string
  match: string[]
  title: string
  desc: string
  optional?: boolean
}

export function ShortcutExplorer({ items }: { items: ShortcutItem[] }) {
  const [pressed, setPressed] = useState<string | null>(null)

  useEffect(() => {
    let timer: number | undefined
    const onKey = (event: KeyboardEvent) => {
      const hit = items.find((item) => item.match.includes(event.key))
      if (!hit) return
      setPressed(hit.keys)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setPressed(null), 900)
    }
    // Hanya mengamati; pintasan aslinya tetap berjalan seperti biasa.
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(timer)
    }
  }, [items])

  return (
    <>
      <p className="mt-1 text-xs text-[var(--mimbar-text-muted)]">
        Tekan tombol di keyboard—kartunya akan menyala. Pintasan tetap dijalankan, jadi hati-hati
        dengan <Kbd>F</Kbd> (membuka output) saat acara berlangsung.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => {
          const lit = pressed === item.keys
          return (
            <div
              key={item.keys}
              className={`rounded-xl border p-3 transition-all duration-200 ${
                lit
                  ? 'scale-[1.03] border-[var(--mimbar-accent)] bg-[var(--mimbar-accent-soft)] shadow-md'
                  : 'border-[var(--mimbar-border)] bg-[var(--mimbar-bg)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <kbd
                  className={`inline-block rounded-md border px-2 py-0.5 font-mono text-xs font-semibold transition-colors ${
                    lit
                      ? 'border-[var(--mimbar-accent)] bg-[var(--mimbar-accent)] text-white'
                      : 'border-[var(--mimbar-border)] bg-[var(--mimbar-card)] text-[var(--mimbar-accent)]'
                  }`}
                >
                  {item.keys}
                </kbd>
                {item.optional && (
                  <span className="rounded-full bg-[var(--mimbar-surface)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--mimbar-text-muted)]">
                    opsional
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs font-semibold text-[var(--mimbar-text)]">{item.title}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--mimbar-text-muted)]">
                {item.desc}
              </p>
            </div>
          )
        })}
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* FAQ kendala                                                         */
/* ------------------------------------------------------------------ */

export function Faq({ items }: { items: Array<{ q: string; a: ReactNode }> }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="divide-y divide-[var(--mimbar-border)] overflow-hidden rounded-xl border border-[var(--mimbar-border)]">
      {items.map((item, i) => {
        const isOpen = open === i
        return (
          <div key={item.q} className="bg-[var(--mimbar-bg)]">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--mimbar-text)] hover:bg-[var(--mimbar-surface)]"
            >
              {item.q}
              <span
                className={`text-[var(--mimbar-accent)] transition-transform duration-200 ${isOpen ? 'rotate-45' : ''}`}
              >
                +
              </span>
            </button>
            {isOpen && (
              <div className="mimbar-fade-in px-3.5 pb-3 text-xs leading-relaxed text-[var(--mimbar-text-muted)]">
                {item.a}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
