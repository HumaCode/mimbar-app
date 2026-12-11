import { useState } from 'react'
import {
  AudioYouTubeIllustration,
  GuideCard,
  HeroIllustration,
  LayoutModesIllustration,
  PresetRemoteIllustration,
  ProjectorExtendIllustration,
} from './guide-illustrations'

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
              yang aktif menjadi <strong>Siaga</strong>—proyektor akan otomatis menampilkan gambar,
              video banner, atau wallpaper latar yang sudah Anda atur di Pengaturan.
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
                  <strong>Aktifkan Remote</strong>, lalu buka URL lengkap yang ditampilkan (port{' '}
                  <code>4120</code>, termasuk <code>?token=…</code>) di browser HP yang terhubung ke
                  Wi-Fi yang sama untuk mengganti slot, halaman PDF, musik, dan volume dari jauh.
                  Token berganti setiap kali remote diaktifkan ulang.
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
