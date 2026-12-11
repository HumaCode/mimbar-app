import { useState, type ReactNode } from 'react'
import {
  AudioYouTubeIllustration,
  GuideCard,
  HeroIllustration,
  PresetRemoteIllustration,
  ProjectorExtendIllustration,
} from './guide-illustrations'
import {
  Faq,
  Kbd,
  LayoutPlayground,
  SetupChecklist,
  ShortcutExplorer,
  ShowFeaturesSimulator,
  type GuideNavTarget,
  type ShortcutItem,
} from './guide-interactive'

type GuideCategory =
  'all' | 'panggung' | 'proyektor' | 'tayangan' | 'audio' | 'preset-remote' | 'pintasan' | 'kendala'

const CATEGORY_TABS: Array<{ id: GuideCategory; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'panggung', label: 'Panggung & Materi' },
  { id: 'proyektor', label: 'Proyektor & Latar' },
  { id: 'tayangan', label: 'Fitur Tayangan' },
  { id: 'audio', label: 'Musik & YouTube' },
  { id: 'preset-remote', label: 'Preset, File & Remote' },
  { id: 'pintasan', label: 'Pintasan' },
  { id: 'kendala', label: 'Kendala Umum' },
]

const SHORTCUTS: ShortcutItem[] = [
  {
    keys: '1 – 6',
    match: ['1', '2', '3', '4', '5', '6'],
    title: 'Toggle Layar',
    desc: 'Menayangkan / menyiagakan slot ke-1 sampai ke-6.',
  },
  {
    keys: 'N',
    match: ['n', 'N'],
    title: 'Musik Latar',
    desc: 'Memutar atau menjeda musik latar.',
  },
  {
    keys: 'Spasi',
    match: [' '],
    title: 'Putar / Jeda Video',
    desc: 'Memutar atau menjeda video slot terpilih.',
  },
  {
    keys: '← / →',
    match: ['ArrowLeft', 'ArrowRight'],
    title: 'Halaman PDF',
    desc: 'Halaman sebelumnya / berikutnya.',
  },
  {
    keys: '↑ / ↓',
    match: ['ArrowUp', 'ArrowDown'],
    title: 'Volume Slot',
    desc: 'Volume video slot terpilih ±5%.',
  },
  {
    keys: '+ / − / 0',
    match: ['+', '=', '-', '_', '0'],
    title: 'Zoom & Reset',
    desc: 'Perbesar, perkecil, atau reset ke 100%.',
  },
  {
    keys: 'F',
    match: ['f', 'F'],
    title: 'Buka / Tutup Output',
    desc: 'Membuka atau menutup layar proyektor.',
  },
  {
    keys: 'Esc',
    match: ['Escape'],
    title: 'Tutup Output',
    desc: 'Menutup layar output dengan cepat.',
  },
  {
    keys: 'B',
    match: ['b', 'B'],
    title: 'Blank Darurat',
    desc: 'Menutup output seketika (aktifkan Layar Darurat).',
    optional: true,
  },
  {
    keys: 'Z',
    match: ['z', 'Z'],
    title: 'Freeze Output',
    desc: 'Menahan tampilan output (aktifkan Layar Darurat).',
    optional: true,
  },
]

const steps = 'list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[var(--mimbar-text-muted)]'
const strong = 'text-[var(--mimbar-text)]'

function Tip({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 rounded-xl border border-[var(--mimbar-accent)]/30 bg-[var(--mimbar-accent-soft)]/70 p-3 text-xs text-[var(--mimbar-text)]">
      {children}
    </div>
  )
}

function SectionCard({
  badge,
  title,
  isNew,
  children,
}: {
  badge: string
  title: string
  isNew?: boolean
  children: ReactNode
}) {
  return (
    <article className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
      <div className="flex items-center gap-2">
        <span className="inline-flex rounded-full bg-[var(--mimbar-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--mimbar-text-muted)]">
          {badge}
        </span>
        {isNew && (
          <span className="inline-flex rounded-full bg-[var(--mimbar-accent)] px-2 py-0.5 text-[10px] font-semibold text-white">
            Baru
          </span>
        )}
      </div>
      <h3 className="mt-2 text-sm font-semibold text-[var(--mimbar-text)]">{title}</h3>
      <div className="mt-3">{children}</div>
    </article>
  )
}

interface Section {
  id: string
  category: Exclude<GuideCategory, 'all'>
  /** Teks tambahan untuk pencarian (selain judul). */
  keywords: string
  title: string
  render: () => ReactNode
}

export function GuideView({ onNavigate }: { onNavigate?: (tab: GuideNavTarget) => void }) {
  const [category, setCategory] = useState<GuideCategory>('all')
  const [query, setQuery] = useState('')
  const navigate = (tab: GuideNavTarget) => onNavigate?.(tab)

  const sections: Section[] = [
    {
      id: 'materi',
      category: 'panggung',
      title: 'Mengisi & Mengosongkan Slot Materi',
      keywords:
        'slot materi pdf gambar video pilih file drag drop seret link google drive youtube tiktok instagram kosongkan hapus ganti',
      render: () => (
        <GuideCard
          badge="Bagian 1"
          title="Mengisi & Mengosongkan Slot Materi"
          illustration={<SlotFillIllustration />}
        >
          <ol className={steps}>
            <li>
              <strong className={strong}>Tiga cara mengisi slot</strong> (hingga{' '}
              <strong>6 slot</strong> berisi PDF, gambar, atau video):
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  Klik area kosong atau tombol <strong>Pilih file</strong>.
                </li>
                <li>
                  <strong>Seret file</strong> dari Explorer langsung ke kartu slot{' '}
                  <span className="rounded bg-[var(--mimbar-accent)] px-1 text-[10px] font-semibold text-white">
                    Baru
                  </span>
                  .
                </li>
                <li>
                  Klik <strong>+ Link</strong> lalu tempel link{' '}
                  <strong>Google Drive/Docs/Slides</strong>, <strong>YouTube</strong>,{' '}
                  <strong>TikTok</strong>, atau <strong>Instagram</strong>. Video YouTube bisa
                  langsung diputar atau diunduh offline (hingga 1080p).
                </li>
              </ul>
            </li>
            <li>
              <strong className={strong}>Kosongkan materi:</strong> klik <strong>Kosongkan</strong>{' '}
              di kartu slot. Slot tetap ada dan kembali siaga—tidak perlu menghapus lalu menambah
              slot baru. Jika slot sedang tayang, Anda akan diminta konfirmasi dulu.
            </li>
            <li>
              <strong className={strong}>Tayang vs Siaga:</strong> klik label{' '}
              <strong>Tayang di layar / Siaga</strong> atau tekan <Kbd>1</Kbd>–<Kbd>6</Kbd>.
            </li>
            <li>
              <strong className={strong}>Kontrol materi:</strong> video punya Putar/Jeda, Ulang, bar
              durasi, volume, dan Autoplay; PDF punya navigasi halaman, zoom, putar 90°, dan{' '}
              <strong>⛶ Perbesar</strong> (presenter view untuk operator).
            </li>
          </ol>
        </GuideCard>
      ),
    },
    {
      id: 'layout',
      category: 'panggung',
      title: 'Coba Mode Tata Letak',
      keywords:
        'layout tata letak layar tunggal kolom sejajar grid sorot utama spotlight crossfade',
      render: () => (
        <SectionCard badge="Bagian 2 · Interaktif" title="Coba Mode Tata Letak">
          <LayoutPlayground />
        </SectionCard>
      ),
    },
    {
      id: 'proyektor',
      category: 'proyektor',
      title: 'Proyektor, Mode Extend & Latar Standby',
      keywords:
        'proyektor tv hdmi extend duplicate win p layar output latar belakang wallpaper banner video mp4 standby jeda',
      render: () => (
        <GuideCard
          badge="Bagian 3"
          title="Proyektor, Mode Extend & Latar Standby"
          illustration={<ProjectorExtendIllustration />}
        >
          <ol className={steps}>
            <li>
              Colokkan HDMI, tekan <Kbd>Win + P</Kbd> lalu pilih <strong>Extend</strong>—
              <em>jangan Duplicate</em>.
            </li>
            <li>
              Di{' '}
              <button
                type="button"
                onClick={() => navigate('pengaturan')}
                className="cursor-pointer font-semibold text-[var(--mimbar-accent)] underline"
              >
                Pengaturan → Layar Output
              </button>
              , pilih proyektor, lalu klik <strong>Tampilkan output</strong> atau tekan <Kbd>F</Kbd>
              .
            </li>
            <li>
              <strong className={strong}>Latar standby:</strong> saat slot kosong/siaga, proyektor
              menampilkan wallpaper desktop, gambar, atau{' '}
              <strong>video banner bergerak (MP4/WebM)</strong>{' '}
              <span className="rounded bg-[var(--mimbar-accent)] px-1 text-[10px] font-semibold text-white">
                Baru
              </span>
              —diputar berulang tanpa suara. Pilih lewat{' '}
              <strong>Pengaturan → Pilih gambar / video latar</strong>; pilihan tetap tersimpan
              setelah aplikasi ditutup.
            </li>
          </ol>
          <Tip>
            <strong>Tips jeda acara:</strong> jangan tutup output agar proyektor tidak kembali ke
            desktop. Cukup jadikan slot <strong>Siaga</strong>—banner Anda langsung tampil.
          </Tip>
        </GuideCard>
      ),
    },
    {
      id: 'tayangan',
      category: 'tayangan',
      title: 'Fitur Tayangan Opsional',
      keywords:
        'blank freeze darurat hitam timer pembicara waktu habis hitung mundur countdown teks berjalan ticker pengumuman',
      render: () => (
        <SectionCard badge="Bagian 4 · Simulasi" title="Fitur Tayangan Opsional" isNew>
          <ShowFeaturesSimulator onOpenSettings={() => navigate('pengaturan')} />
        </SectionCard>
      ),
    },
    {
      id: 'audio',
      category: 'audio',
      title: 'Musik Latar, Playlist & YouTube',
      keywords: 'musik latar audio lagu playlist mp3 youtube unduh offline iklan piringan',
      render: () => (
        <GuideCard
          badge="Bagian 5"
          title="Musik Latar, Playlist & YouTube"
          illustration={<AudioYouTubeIllustration />}
        >
          <ol className={steps}>
            <li>
              <strong className={strong}>File lokal:</strong> klik <strong>Pilih lagu</strong> di
              bar bawah untuk menambahkan satu atau banyak MP3/WAV/M4A ke playlist.
            </li>
            <li>
              <strong className={strong}>YouTube:</strong> klik <strong>+ YouTube</strong>, tempel
              link, lalu <strong>Putar &amp; Tambah</strong>. Hanya audionya yang diputar.
            </li>
            <li>
              <strong className={strong}>Unduh offline:</strong> tombol{' '}
              <strong>⬇ Unduh Offline</strong> menyimpan lagu agar bebas iklan dan tetap jalan tanpa
              internet. Unduhan berjalan di latar tanpa membuat layar lag.
            </li>
            <li>
              <strong className={strong}>Kontrol:</strong> klik piringan hitam atau tekan{' '}
              <Kbd>N</Kbd>, geser bar durasi, dan centang <strong>Ulangi</strong> untuk memutar
              playlist terus-menerus.
            </li>
          </ol>
        </GuideCard>
      ),
    },
    {
      id: 'preset-remote',
      category: 'preset-remote',
      title: 'Preset, File Unduhan & Remote HP',
      keywords: 'preset simpan muat file unduhan hapus preview remote hp qr code pindai wifi token',
      render: () => (
        <GuideCard
          badge="Bagian 6"
          title="Preset, File Unduhan & Remote HP"
          illustration={<PresetRemoteIllustration />}
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <InfoTile title="Preset Acara" action="Buka Preset" onAction={() => navigate('preset')}>
              Simpan susunan slot, layout, volume, dan playlist. Hari-H tinggal klik{' '}
              <strong>Muat</strong>.
            </InfoTile>
            <InfoTile
              title="File Unduhan"
              action="Buka File Unduhan"
              onAction={() => navigate('file')}
            >
              Hasil unduhan link & YouTube dikelompokkan per preset: <strong>Preview</strong>,{' '}
              <strong>Download</strong> salinan, atau <strong>Hapus</strong>.
            </InfoTile>
            <InfoTile
              title="Remote via HP"
              action="Buka Pengaturan"
              onAction={() => navigate('pengaturan')}
              isNew
            >
              Aktifkan remote, lalu <strong>pindai QR code</strong> dengan kamera HP di Wi-Fi yang
              sama. Token berganti tiap remote dinyalakan ulang.
            </InfoTile>
          </div>
        </GuideCard>
      ),
    },
    {
      id: 'pintasan',
      category: 'pintasan',
      title: 'Pintasan Keyboard',
      keywords: 'pintasan keyboard shortcut tombol',
      render: () => (
        <SectionCard badge="Bagian 7 · Coba tekan" title="Pintasan Keyboard">
          <ShortcutExplorer items={SHORTCUTS} />
        </SectionCard>
      ),
    },
    {
      id: 'kendala',
      category: 'kendala',
      title: 'Kendala Umum & Solusinya',
      keywords:
        'kendala masalah error firewall hp tidak bisa video tidak jalan codec unduhan gagal proyektor duplicate latar hilang splash',
      render: () => (
        <SectionCard badge="Bagian 8" title="Kendala Umum & Solusinya">
          <Faq
            items={[
              {
                q: 'Output muncul di layar laptop, bukan di proyektor',
                a: (
                  <>
                    Pastikan mode <strong>Extend</strong> (<Kbd>Win + P</Kbd>), bukan Duplicate.
                    Lalu pilih layar proyektor di Pengaturan → Layar Output dan buka ulang output.
                  </>
                ),
              },
              {
                q: 'HP tidak bisa membuka remote',
                a: (
                  <>
                    HP dan laptop harus di Wi-Fi yang sama. Saat Windows Firewall bertanya, pilih{' '}
                    <strong>Allow</strong> untuk jaringan Private. Gunakan QR/URL terbaru—token
                    berubah setiap remote dinyalakan ulang.
                  </>
                ),
              },
              {
                q: 'Video tidak mau diputar',
                a: (
                  <>
                    Gunakan <strong>MP4 (H.264)</strong> agar paling aman. Sebagian file .mov/.mkv
                    memakai codec yang tidak didukung; konversi dulu ke MP4.
                  </>
                ),
              },
              {
                q: 'Unduhan link gagal atau file rusak',
                a: (
                  <>
                    Pastikan link bersifat publik (Google Drive: “Siapa saja yang memiliki link”).
                    Unduhan yang terputus tidak disimpan, jadi cukup coba lagi. Jika file lama
                    rusak, hapus dari{' '}
                    <button
                      type="button"
                      onClick={() => navigate('file')}
                      className="cursor-pointer font-semibold text-[var(--mimbar-accent)] underline"
                    >
                      File Unduhan
                    </button>{' '}
                    lalu unduh ulang.
                  </>
                ),
              },
              {
                q: 'Saya tidak melihat tombol Blank, Timer, atau Teks Berjalan',
                a: (
                  <>
                    Fitur tayangan nonaktif secara default. Nyalakan di{' '}
                    <button
                      type="button"
                      onClick={() => navigate('pengaturan')}
                      className="cursor-pointer font-semibold text-[var(--mimbar-accent)] underline"
                    >
                      Pengaturan → Fitur Tayangan
                    </button>
                    ; kontrolnya muncul di atas daftar slot pada halaman Panggung.
                  </>
                ),
              },
              {
                q: 'Layar pembuka (splash) terlalu lama',
                a: <>Klik di mana saja atau tekan tombol apa pun untuk langsung melewatinya.</>,
              },
            ]}
          />
        </SectionCard>
      ),
    },
  ]

  const q = query.trim().toLowerCase()
  const visible = sections.filter(
    (section) =>
      (category === 'all' || section.category === category) &&
      (!q || `${section.title} ${section.keywords}`.toLowerCase().includes(q)),
  )

  return (
    <section aria-label="Cara penggunaan MIMBAR" className="flex-1 overflow-y-auto p-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl">
              <span className="inline-flex items-center rounded-full bg-[var(--mimbar-accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--mimbar-accent)]">
                Panduan Operator Acara
              </span>
              <h3 className="mt-2.5 text-lg font-bold tracking-tight text-[var(--mimbar-text)]">
                Cara Menggunakan MIMBAR
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--mimbar-text-muted)]">
                <strong>MIMBAR</strong> memisahkan layar kendali operator di laptop dengan layar
                proyektor audiens. Coba bagian interaktif di bawah—semuanya simulasi, tidak mengubah
                tayangan Anda.
              </p>
            </div>
            <HeroIllustration />
          </div>

          <div className="mt-5 border-t border-[var(--mimbar-border)] pt-4">
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-[var(--mimbar-text-muted)]">
                ⌕
              </span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari panduan… mis. banner, QR, blank, drag, youtube"
                aria-label="Cari panduan"
                className="w-full rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] py-2 pr-3 pl-8 text-xs outline-none focus:border-[var(--mimbar-accent)]"
              />
            </div>
            <div
              role="tablist"
              aria-label="Kategori panduan"
              className="mt-3 flex flex-wrap items-center gap-1.5"
            >
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={category === tab.id}
                  onClick={() => setCategory(tab.id)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                    category === tab.id
                      ? 'bg-[var(--mimbar-accent)] text-white shadow-2xs'
                      : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text-muted)] hover:bg-[var(--mimbar-border)] hover:text-[var(--mimbar-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {category === 'all' && !q && <SetupChecklist onNavigate={navigate} />}

        {visible.map((section) => (
          <div key={section.id} className="mimbar-fade-in">
            {section.render()}
          </div>
        ))}

        {visible.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--mimbar-border)] p-8 text-center text-xs text-[var(--mimbar-text-muted)]">
            Tidak ada panduan untuk “{query}”.{' '}
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setCategory('all')
              }}
              className="cursor-pointer font-semibold text-[var(--mimbar-accent)] underline"
            >
              Tampilkan semua
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

function InfoTile({
  title,
  action,
  onAction,
  isNew,
  children,
}: {
  title: string
  action: string
  onAction: () => void
  isNew?: boolean
  children: ReactNode
}) {
  return (
    <div className="flex flex-col rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-3">
      <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--mimbar-text)]">
        {title}
        {isNew && (
          <span className="rounded bg-[var(--mimbar-accent)] px-1 text-[9px] font-semibold text-white">
            Baru
          </span>
        )}
      </h4>
      <p className="mt-1.5 flex-1 text-[11px] leading-relaxed text-[var(--mimbar-text-muted)]">
        {children}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="mt-2.5 cursor-pointer self-start rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2 py-1 text-[11px] font-medium text-[var(--mimbar-accent)] hover:bg-[var(--mimbar-surface)]"
      >
        {action} →
      </button>
    </div>
  )
}

/** Ilustrasi beranimasi: file diseret masuk ke kartu slot. */
function SlotFillIllustration() {
  return (
    <svg viewBox="0 0 190 120" className="h-28 w-48" aria-hidden="true">
      <rect
        x="40"
        y="22"
        width="120"
        height="86"
        rx="10"
        fill="#fff"
        stroke="#4c7c73"
        strokeWidth="2"
      />
      <rect
        x="50"
        y="38"
        width="100"
        height="52"
        rx="6"
        fill="#dceae6"
        stroke="#4c7c73"
        strokeDasharray="4 3"
      />
      <text x="100" y="68" textAnchor="middle" fontSize="9" fill="#4c7c73" fontWeight="600">
        Lepas di sini
      </text>
      <text x="50" y="33" fontSize="8" fill="#272724" fontWeight="600">
        Layar 1
      </text>
      <g className="mimbar-guide-drag">
        <rect x="6" y="6" width="34" height="42" rx="4" fill="#f9f8f4" stroke="#65635c" />
        <rect x="12" y="14" width="22" height="3" rx="1.5" fill="#c0392b" />
        <rect x="12" y="21" width="16" height="2.5" rx="1.25" fill="#dfd9ce" />
        <rect x="12" y="27" width="20" height="2.5" rx="1.25" fill="#dfd9ce" />
        <text x="23" y="42" textAnchor="middle" fontSize="7" fill="#65635c" fontWeight="700">
          PDF
        </text>
        <path d="M32 44 l6 10 l2 -5 l5 -1 z" fill="#272724" />
      </g>
    </svg>
  )
}
