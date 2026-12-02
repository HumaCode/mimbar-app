import { useState } from 'react'

type GuideCategory = 'all' | 'panggung' | 'proyektor' | 'audio' | 'preset-remote' | 'pintasan'

const CATEGORY_TABS: Array<{ id: GuideCategory; label: string }> = [
  { id: 'all', label: 'Semua Panduan' },
  { id: 'panggung', label: 'Panggung & Materi' },
  { id: 'proyektor', label: 'Proyektor & Extend' },
  { id: 'audio', label: 'Musik & YouTube' },
  { id: 'preset-remote', label: 'Preset & Remote HP' },
  { id: 'pintasan', label: 'Pintasan Keyboard' },
]

const SHORTCUT_ITEMS: Array<{ keys: string; title: string; desc: string }> = [
  {
    keys: '1 – 6',
    title: 'Toggle Layar',
    desc: 'Menayangkan / menyiagakan slot ke-1 sampai ke-6.',
  },
  { keys: 'N', title: 'Musik Latar', desc: 'Memutar atau menjeda musik latar yang sedang aktif.' },
  {
    keys: 'Spasi',
    title: 'Putar / Jeda Video',
    desc: 'Memutar atau menjeda video pada slot terpilih.',
  },
  {
    keys: '← / →',
    title: 'Halaman PDF',
    desc: 'Berpindah halaman PDF sebelumnya atau berikutnya.',
  },
  {
    keys: '↑ / ↓',
    title: 'Volume Slot',
    desc: 'Menaikkan atau menurunkan volume video slot (±5%).',
  },
  {
    keys: '+ / − / 0',
    title: 'Zoom & Reset',
    desc: 'Perbesar, perkecil, atau reset tampilan ke 100%.',
  },
  {
    keys: 'F',
    title: 'Buka / Tutup Output',
    desc: 'Membuka atau menutup layar output / proyektor.',
  },
  { keys: 'Esc', title: 'Tutup Output', desc: 'Menutup jendela layar output dengan cepat.' },
]

export function GuideView() {
  const [category, setCategory] = useState<GuideCategory>('all')

  const show = (id: Exclude<GuideCategory, 'all'>) => category === 'all' || category === id

  return (
    <section aria-label="Cara penggunaan MIMBAR" className="flex-1 overflow-y-auto p-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        {/* Hero pengantar */}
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
                <strong>MIMBAR</strong> (<em>Multimedia Interaktif Manajemen Bahan Acara Resmi</em>)
                memisahkan layar kendali operator di laptop dengan layar proyektor audiens agar
                acara berjalan rapi, mulus, dan bebas gangguan.
              </p>
            </div>
            <HeroIllustration />
          </div>

          {/* Filter kategori */}
          <div
            role="tablist"
            aria-label="Kategori panduan"
            className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-[var(--mimbar-border)] pt-4"
          >
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={category === tab.id}
                onClick={() => setCategory(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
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

        {/* 1. Panggung, Slot Materi & Mode Tata Letak */}
        {show('panggung') && (
          <GuideCard
            badge="Bagian 1"
            title="Mengelola Layar (Slot Materi) & Tata Letak"
            illustration={<LayoutModesIllustration />}
          >
            <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[var(--mimbar-text-muted)]">
              <li>
                <strong className="text-[var(--mimbar-text)]">Pilih atau tambah slot:</strong> Anda
                bisa memasang hingga <strong>6 slot</strong> sekaligus (Layar 1–6) berisi{' '}
                <strong>PDF</strong>, <strong>Gambar</strong>, atau <strong>Video</strong>. Klik
                area kotak kosong atau tombol <strong>Pilih file</strong> pada kartu.
              </li>
              <li>
                <strong className="text-[var(--mimbar-text)]">Tayang vs Siaga:</strong> Klik tombol{' '}
                <strong>Siaga / Tayang di layar</strong> untuk menampilkan atau menyembunyikan slot
                tersebut di proyektor.
              </li>
              <li>
                <strong className="text-[var(--mimbar-text)]">Pilih 4 Mode Tata Letak:</strong>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  <li>
                    <strong>Layar Tunggal:</strong> Hanya 1 layar yang tampil penuh (berpindah layar
                    memakai efek <em>crossfade</em> halus).
                  </li>
                  <li>
                    <strong>Kolom Sejajar:</strong> Menampilkan semua layar yang aktif berdampingan
                    kiri–kanan.
                  </li>
                  <li>
                    <strong>Grid:</strong> Menyusun semua layar aktif dalam kotak-kotak merata.
                  </li>
                  <li>
                    <strong>Sorot Utama:</strong> Semua layar aktif tampil bersama, dengan 1 layar
                    bertanda <strong>★ Utama</strong> lebih besar di sisi kiri.
                  </li>
                </ul>
              </li>
              <li>
                <strong className="text-[var(--mimbar-text)]">Kontrol Video &amp; PDF:</strong>{' '}
                Untuk video tersedia <strong>▶ Putar / ⏸ Jeda</strong>, <strong>⏮ Ulang</strong>,{' '}
                <strong>bar durasi</strong>, volume, dan pilihan <strong>Autoplay: Off / On</strong>{' '}
                (bawaan <em>Off</em> agar video tidak langsung berputar sebelum siap). Untuk PDF
                tersedia navigasi halaman, zoom, putar 90°, dan fit halaman.
              </li>
            </ol>
          </GuideCard>
        )}

        {/* 2. Proyektor & Mode Extend */}
        {show('proyektor') && (
          <GuideCard
            badge="Bagian 2"
            title="Menghubungkan ke Proyektor / TV (Mode Extend)"
            illustration={<ProjectorExtendIllustration />}
          >
            <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[var(--mimbar-text-muted)]">
              <li>
                Colokkan kabel HDMI proyektor ke laptop, lalu tekan{' '}
                <kbd className="rounded border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--mimbar-text)]">
                  Win + P
                </kbd>{' '}
                dan pilih <strong>Extend (Perluas)</strong> — <em>jangan Duplicate</em>.
              </li>
              <li>
                Di menu <strong>Pengaturan → Layar Output</strong>, pastikan monitor kedua/proyektor
                terpilih, lalu klik <strong>Tampilkan output (F)</strong>.
              </li>
              <li>
                <strong>Hasilnya:</strong> Layar laptop tetap menampilkan{' '}
                <strong>Papan Kontrol</strong> untuk operator, sementara proyektor hanya menayangkan
                materi secara <strong>fullscreen bersih</strong> tanpa bar kontrol bawah.
              </li>
            </ol>

            <div className="mt-3 rounded-xl border border-[var(--mimbar-accent)]/30 bg-[var(--mimbar-accent-soft)]/70 p-3 text-xs text-[var(--mimbar-text)]">
              <strong>Tips Jeda Acara:</strong> Saat jeda pembicara, jangan klik{' '}
              <em>Tutup output</em> agar proyektor tidak kembali ke desktop Windows. Cukup ubah slot
              yang aktif menjadi <strong>Siaga</strong>—proyektor akan otomatis menampilkan gambar
              latar/wallpaper yang sudah Anda atur di Pengaturan.
            </div>
          </GuideCard>
        )}

        {/* 3. Musik Latar & YouTube */}
        {show('audio') && (
          <GuideCard
            badge="Bagian 3"
            title="Musik Latar, Playlist & Musik dari YouTube"
            illustration={<AudioYouTubeIllustration />}
          >
            <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[var(--mimbar-text-muted)]">
              <li>
                <strong className="text-[var(--mimbar-text)]">File Audio Lokal:</strong> Klik{' '}
                <strong>Pilih lagu / Tambah lagu</strong> di bagian bawah untuk memasukkan satu atau
                banyak file MP3/WAV/M4A ke dalam playlist.
              </li>
              <li>
                <strong className="text-[var(--mimbar-text)]">Musik dari YouTube:</strong> Klik{' '}
                <strong>+ YouTube</strong>, tempel link YouTube, lalu klik{' '}
                <strong>Putar &amp; Tambah</strong>. Audio diputar tanpa menampilkan video.
              </li>
              <li>
                <strong className="text-[var(--mimbar-text)]">Unduh Offline (Bebas Iklan):</strong>{' '}
                Lagu berlabel <strong>YouTube</strong> memiliki tombol{' '}
                <strong>⬇ Unduh Offline</strong>. Anda bisa mengunduhnya sambil lagu tetap diputar
                (proses unduhan berjalan terpisah agar tidak membuat audio atau Layar 1–6 lag).
              </li>
              <li>
                <strong className="text-[var(--mimbar-text)]">Kontrol Putar:</strong> Klik ikon
                piringan hitam atau tekan{' '}
                <kbd className="rounded border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--mimbar-text)]">
                  N
                </kbd>{' '}
                untuk putar/jeda, geser bar durasi untuk pindah menit, atau klik{' '}
                <strong>⏮ Ulang</strong> untuk mengulang dari <code>0:00</code>.
              </li>
            </ol>
          </GuideCard>
        )}

        {/* 4. Preset & Remote HP */}
        {show('preset-remote') && (
          <GuideCard
            badge="Bagian 4"
            title="Preset Acara & Kontrol Jarak Jauh dari HP"
            illustration={<PresetRemoteIllustration />}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-3.5">
                <h4 className="text-xs font-semibold text-[var(--mimbar-text)]">
                  Preset Acara (Simpan &amp; Muat)
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--mimbar-text-muted)]">
                  Simpan susunan seluruh slot, layout, volume, dan playlist musik Anda di tab{' '}
                  <strong>Preset</strong> sebelum acara dimulai. Saat hari-H, cukup klik{' '}
                  <strong>Muat</strong> agar semua materi langsung siap.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-3.5">
                <h4 className="text-xs font-semibold text-[var(--mimbar-text)]">
                  Remote Control via Browser HP
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--mimbar-text-muted)]">
                  Buka tab <strong>Pengaturan → Kontrol Jarak Jauh</strong>, klik{' '}
                  <strong>Aktifkan Remote</strong>, lalu buka alamat IP (port <code>4120</code>) di
                  browser HP yang terhubung ke Wi-Fi yang sama untuk mengganti slot, halaman PDF,
                  musik, dan volume dari jauh.
                </p>
              </div>
            </div>
          </GuideCard>
        )}

        {/* 5. Pintasan Keyboard */}
        {show('pintasan') && (
          <div className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
            <span className="inline-flex rounded-full bg-[var(--mimbar-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--mimbar-text-muted)]">
              Bagian 5
            </span>
            <h3 className="mt-2 text-sm font-semibold text-[var(--mimbar-text)]">
              Daftar Pintasan Keyboard Cepat
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {SHORTCUT_ITEMS.map((item) => (
                <div
                  key={item.keys}
                  className="rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-3"
                >
                  <kbd className="inline-block rounded-md border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--mimbar-accent)]">
                    {item.keys}
                  </kbd>
                  <p className="mt-2 text-xs font-semibold text-[var(--mimbar-text)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--mimbar-text-muted)]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function GuideCard({
  badge,
  title,
  illustration,
  children,
}: {
  badge: string
  title: string
  illustration: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <article className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
      <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[1fr_220px]">
        <div>
          <span className="inline-flex rounded-full bg-[var(--mimbar-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--mimbar-text-muted)]">
            {badge}
          </span>
          <h3 className="mt-2 text-sm font-semibold text-[var(--mimbar-text)]">{title}</h3>
          <div className="mt-3">{children}</div>
        </div>
        <div className="flex items-center justify-center rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-3">
          {illustration}
        </div>
      </div>
    </article>
  )
}

function HeroIllustration() {
  return (
    <svg viewBox="0 0 180 100" className="h-24 w-44 shrink-0" aria-hidden="true">
      <rect
        x="6"
        y="12"
        width="82"
        height="58"
        rx="6"
        fill="var(--mimbar-surface)"
        stroke="var(--mimbar-border)"
        strokeWidth="2"
      />
      <rect x="14" y="20" width="30" height="20" rx="3" fill="var(--mimbar-accent)" />
      <rect x="48" y="20" width="32" height="20" rx="3" fill="var(--mimbar-card)" />
      <rect x="14" y="45" width="66" height="6" rx="3" fill="var(--mimbar-border)" />
      <rect x="14" y="55" width="44" height="6" rx="3" fill="var(--mimbar-accent-soft)" />
      <path
        d="M 92 41 L 106 41"
        stroke="var(--mimbar-accent)"
        strokeWidth="2"
        strokeDasharray="3 2"
      />
      <rect
        x="110"
        y="8"
        width="64"
        height="66"
        rx="6"
        fill="var(--mimbar-accent)"
        opacity="0.92"
      />
      <rect x="116" y="15" width="52" height="40" rx="3" fill="var(--mimbar-card)" />
      <circle cx="142" cy="35" r="9" fill="var(--mimbar-accent-soft)" />
      <polygon points="139,31 139,39 147,35" fill="var(--mimbar-accent)" />
      <rect x="128" y="61" width="28" height="4" rx="2" fill="#ffffff" opacity="0.6" />
      <text x="142" y="88" textAnchor="middle" fontSize="9" fill="var(--mimbar-text-muted)">
        Proyektor
      </text>
      <text x="47" y="88" textAnchor="middle" fontSize="9" fill="var(--mimbar-text-muted)">
        Operator
      </text>
    </svg>
  )
}

function LayoutModesIllustration() {
  return (
    <svg viewBox="0 0 190 120" className="h-28 w-48" aria-hidden="true">
      {/* Layar Tunggal */}
      <rect
        x="6"
        y="6"
        width="82"
        height="48"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect
        x="12"
        y="12"
        width="70"
        height="30"
        rx="3"
        fill="var(--mimbar-accent)"
        opacity="0.85"
      />
      <text x="47" y="51" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-text-muted)">
        Layar Tunggal
      </text>

      {/* Kolom Sejajar */}
      <rect
        x="102"
        y="6"
        width="82"
        height="48"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect
        x="108"
        y="12"
        width="33"
        height="30"
        rx="3"
        fill="var(--mimbar-accent)"
        opacity="0.85"
      />
      <rect x="145" y="12" width="33" height="30" rx="3" fill="var(--mimbar-accent-soft)" />
      <text x="143" y="51" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-text-muted)">
        Kolom Sejajar
      </text>

      {/* Grid */}
      <rect
        x="6"
        y="64"
        width="82"
        height="48"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect
        x="12"
        y="70"
        width="33"
        height="14"
        rx="2"
        fill="var(--mimbar-accent)"
        opacity="0.85"
      />
      <rect x="49" y="70" width="33" height="14" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="12" y="87" width="33" height="14" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="49" y="87" width="33" height="14" rx="2" fill="var(--mimbar-surface)" />
      <text x="47" y="109" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-text-muted)">
        Grid
      </text>

      {/* Sorot Utama */}
      <rect
        x="102"
        y="64"
        width="82"
        height="48"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect
        x="108"
        y="70"
        width="44"
        height="31"
        rx="2"
        fill="var(--mimbar-accent)"
        opacity="0.9"
      />
      <rect x="155" y="70" width="23" height="14" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="155" y="87" width="23" height="14" rx="2" fill="var(--mimbar-surface)" />
      <text x="143" y="109" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-text-muted)">
        Sorot Utama ★
      </text>
    </svg>
  )
}

function ProjectorExtendIllustration() {
  return (
    <svg viewBox="0 0 190 115" className="h-28 w-48" aria-hidden="true">
      <rect
        x="8"
        y="16"
        width="76"
        height="56"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect x="14" y="23" width="28" height="22" rx="2" fill="var(--mimbar-surface)" />
      <rect x="46" y="23" width="32" height="22" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="14" y="50" width="64" height="14" rx="2" fill="var(--mimbar-surface)" />
      <text x="46" y="86" textAnchor="middle" fontSize="8" fill="var(--mimbar-text-muted)">
        Laptop (Kontrol)
      </text>

      <path d="M 86 44 L 104 44" stroke="var(--mimbar-accent)" strokeWidth="2.5" />
      <text x="95" y="38" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-accent)">
        HDMI
      </text>

      <rect
        x="106"
        y="12"
        width="76"
        height="64"
        rx="5"
        fill="var(--mimbar-accent)"
        opacity="0.92"
      />
      <rect x="112" y="18" width="64" height="52" rx="3" fill="var(--mimbar-card)" />
      <rect x="120" y="28" width="48" height="8" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="120" y="42" width="36" height="6" rx="2" fill="var(--mimbar-surface)" />
      <text x="144" y="90" textAnchor="middle" fontSize="8" fill="var(--mimbar-text-muted)">
        Proyektor (Extend)
      </text>
      <text
        x="95"
        y="106"
        textAnchor="middle"
        fontSize="8"
        fontWeight="600"
        fill="var(--mimbar-accent)"
      >
        Win + P → Extend
      </text>
    </svg>
  )
}

function AudioYouTubeIllustration() {
  return (
    <svg viewBox="0 0 190 110" className="h-28 w-48" aria-hidden="true">
      <rect
        x="12"
        y="14"
        width="166"
        height="82"
        rx="10"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <circle cx="42" cy="46" r="17" fill="#181816" />
      <circle cx="42" cy="46" r="6.5" fill="var(--mimbar-accent)" />
      <circle cx="42" cy="46" r="2" fill="#ffffff" />
      <rect x="68" y="32" width="44" height="12" rx="4" fill="var(--mimbar-surface)" />
      <text x="90" y="41" textAnchor="middle" fontSize="7" fill="var(--mimbar-text-muted)">
        YouTube
      </text>
      <rect x="118" y="32" width="48" height="12" rx="4" fill="var(--mimbar-accent-soft)" />
      <text x="142" y="41" textAnchor="middle" fontSize="7" fill="var(--mimbar-accent)">
        ⬇ Offline
      </text>
      <rect x="68" y="51" width="96" height="6" rx="3" fill="var(--mimbar-surface)" />
      <rect x="24" y="75" width="142" height="5" rx="2.5" fill="var(--mimbar-border)" />
      <rect x="24" y="75" width="64" height="5" rx="2.5" fill="var(--mimbar-accent)" />
      <circle cx="88" cy="77.5" r="4.5" fill="var(--mimbar-accent)" />
    </svg>
  )
}

function PresetRemoteIllustration() {
  return (
    <svg viewBox="0 0 190 110" className="h-28 w-48" aria-hidden="true">
      {/* Kartu Preset */}
      <rect
        x="10"
        y="16"
        width="84"
        height="72"
        rx="8"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect x="20" y="26" width="64" height="10" rx="3" fill="var(--mimbar-accent-soft)" />
      <rect x="20" y="42" width="64" height="10" rx="3" fill="var(--mimbar-surface)" />
      <rect x="20" y="58" width="40" height="16" rx="4" fill="var(--mimbar-accent)" />
      <text x="40" y="69" textAnchor="middle" fontSize="7.5" fill="#ffffff">
        Muat
      </text>
      <text x="52" y="102" textAnchor="middle" fontSize="8" fill="var(--mimbar-text-muted)">
        Preset Acara
      </text>

      {/* HP Remote */}
      <rect x="118" y="12" width="52" height="78" rx="8" fill="var(--mimbar-text)" />
      <rect x="123" y="20" width="42" height="60" rx="4" fill="var(--mimbar-bg)" />
      <rect x="128" y="26" width="32" height="10" rx="3" fill="var(--mimbar-accent)" />
      <rect x="128" y="41" width="32" height="10" rx="3" fill="var(--mimbar-surface)" />
      <rect x="128" y="56" width="32" height="10" rx="3" fill="var(--mimbar-accent-soft)" />
      <text x="144" y="102" textAnchor="middle" fontSize="8" fill="var(--mimbar-text-muted)">
        Remote HP
      </text>
    </svg>
  )
}
