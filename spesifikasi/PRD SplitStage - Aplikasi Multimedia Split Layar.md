# PRD MIMBAR: Aplikasi Multimedia Split Layar untuk Forum

Versi 0.1 (draft), 1 Desember 2026. Nama aplikasi: MIMBAR.

## 1. Ringkasan

MIMBAR adalah aplikasi desktop untuk operator acara (forum, seminar, rapat besar) yang menampilkan beberapa sumber materi sekaligus dalam satu layar terbagi (split). Setiap layar (slot) bisa diaktifkan atau dinonaktifkan, punya volume sendiri, dan hanya slot yang aktif yang tampil di output. Selain itu ada satu jalur audio terpisah (musik latar, misalnya lagu nasional) yang bisa diputar tanpa mengubah tampilan layar.

**Masalah yang diselesaikan.** Saat forum dengan beberapa pemateri, operator harus berpindah antar aplikasi (PowerPoint, pemutar video, pemutar musik) yang masing-masing punya kontrol suara sendiri. Ini rawan salah klik, memakan waktu, dan terlihat tidak rapi di depan audiens.

**Solusi.** Satu aplikasi dengan papan kontrol tunggal: siapkan materi di tiap slot sebelum acara, lalu nyalakan, matikan, dan atur suaranya secara langsung saat acara berlangsung.

## 2. Tujuan dan Non-Tujuan

**Tujuan MVP**

- Operator dapat menyiapkan 1 sampai 6 slot materi (video, gambar, PDF) dan mengatur tiap slot secara mandiri.
- Output split menyesuaikan jumlah slot aktif secara otomatis.
- Volume per slot dan volume musik latar dapat diatur terpisah.
- Seluruh fungsi berjalan offline dan stabil selama acara berlangsung.
- Basis kode memakai Clean Architecture sehingga mudah diuji dan dikembangkan (multi-monitor, kontrol dari HP, preset).

**Non-tujuan (untuk saat ini)**

- Bukan aplikasi presentasi penuh seperti PowerPoint (tidak ada editor slide atau animasi).
- Bukan aplikasi video conference atau streaming.
- Tidak ada akun pengguna, backend server, atau sinkronisasi cloud pada MVP.
- Tidak membuka file PowerPoint (.pptx) langsung. Materi diekspor ke PDF atau gambar terlebih dahulu.
- Output ke beberapa monitor ditunda ke fase berikutnya (arsitektur sudah disiapkan).

## 3. Pengguna dan Skenario

**Pengguna utama:** operator acara (satu orang) yang menjalankan aplikasi di laptop yang tersambung ke satu monitor atau proyektor.

**Skenario utama**

1. Sebelum acara, operator membuat slot "Materi 1", "Materi 2", "Materi 3" dan memilih file untuk tiap slot.
2. Operator memilih lagu nasional untuk musik latar.
3. Saat acara dibuka, operator memutar musik latar, lalu menekan **Tampilkan output**.
4. Saat pemateri pertama tampil, operator menyalakan Materi 1 saja. Saat pemateri kedua bergabung, Materi 2 dinyalakan sehingga layar terbagi dua.
5. Operator mengecilkan volume Materi 1 dan menaikkan volume Materi 2 tanpa mengganggu musik latar.
6. Di akhir acara, semua slot dimatikan dan operator menutup output.

## 4. Ruang Lingkup per Fase

| Fase   | Isi                                                                                                                                                                              |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MVP    | Papan kontrol, 1 sampai 6 slot, toggle aktif/nonaktif, volume per slot, jalur musik latar, output fullscreen satu layar, pintasan keyboard, penampil PDF dengan navigasi halaman |
| Fase 2 | Preset acara (simpan dan muat susunan slot), playlist musik, pilihan layout selain kolom sejajar                                                                                 |
| Fase 3 | Output ke monitor kedua (jendela terpisah), kontrol dari HP lewat WebSocket, pemilihan perangkat keluaran audio per slot                                                         |

## 5. Kebutuhan Fungsional

| ID    | Kebutuhan                                                                                                                                                                                                                | Prioritas |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| FR-01 | Sistem menampilkan daftar slot sebagai kartu di papan kontrol (nama, pratinjau, status, volume).                                                                                                                         | Wajib     |
| FR-02 | Operator dapat menambah slot (maksimal 6) dan menghapus slot (minimal 1).                                                                                                                                                | Wajib     |
| FR-03 | Operator dapat mengganti nama slot.                                                                                                                                                                                      | Wajib     |
| FR-04 | Operator dapat memilih file video, gambar, atau PDF untuk sebuah slot dari penyimpanan lokal.                                                                                                                            | Wajib     |
| FR-05 | Operator dapat mengaktifkan atau menonaktifkan slot. Slot nonaktif tidak tampil dan tidak mengeluarkan suara.                                                                                                            | Wajib     |
| FR-06 | Tata letak output menyesuaikan otomatis dengan jumlah slot aktif (N slot menjadi N kolom pada MVP).                                                                                                                      | Wajib     |
| FR-07 | Setiap slot memiliki volume 0 sampai 100 persen yang bisa diubah kapan saja, termasuk saat output tampil.                                                                                                                | Wajib     |
| FR-08 | Sistem menyediakan satu jalur musik latar: pilih file audio, putar atau jeda, volume, dan opsi ulangi.                                                                                                                   | Wajib     |
| FR-09 | Operator dapat membuka output fullscreen dan menutupnya kembali.                                                                                                                                                         | Wajib     |
| FR-10 | Di output tersedia bar kontrol (HUD) yang muncul saat mouse bergerak dan menghilang otomatis.                                                                                                                            | Wajib     |
| FR-11 | Pintasan keyboard: angka 1 sampai 6 untuk toggle slot, N untuk musik latar, panah atas/bawah untuk volume slot terpilih, panah kiri/kanan untuk pindah halaman PDF pada slot terpilih, F untuk output, Esc untuk keluar. | Wajib     |
| FR-12 | Video pada slot aktif diputar ulang (loop) selama slot aktif dan dijeda saat slot dinonaktifkan.                                                                                                                         | Wajib     |
| FR-13 | Operator dapat menyimpan dan memuat preset acara (susunan slot, nama, volume, dan referensi file).                                                                                                                       | Fase 2    |
| FR-14 | PDF dapat berpindah halaman lewat tombol dan keyboard.                                                                                                                                                                   | Wajib     |
| FR-15 | Output dapat dipindah ke monitor kedua sebagai jendela terpisah.                                                                                                                                                         | Fase 3    |
| FR-16 | Kontrol jarak jauh dari HP melalui jaringan lokal.                                                                                                                                                                       | Fase 3    |

## 6. Kebutuhan Non-Fungsional

- **Keandalan:** tidak ada ketergantungan internet saat runtime. Semua font dan aset dikemas di dalam aplikasi.
- **Performa:** respons toggle slot di bawah 100 ms. Pemutaran video 1080p lancar pada laptop kelas menengah dengan 3 slot aktif.
- **Ketahanan:** jika file sebuah slot hilang atau rusak, slot menampilkan status galat yang jelas dan slot lain tetap berjalan.
- **Kemudahan pakai:** operator dapat menjalankan alur utama tanpa pelatihan. Target kontras dan ukuran tombol cukup untuk dipakai di ruangan gelap.
- **Keamanan:** mengikuti praktik keamanan Electron (lihat bagian 12).
- **Portabilitas:** target Windows 10/11 saja (installer dan versi portabel). macOS dan Linux tidak termasuk dalam lingkup saat ini.
- **Keterujian:** logika domain dan use case dapat diuji tanpa Electron, DOM, atau React.

## 7. Desain Antarmuka

**Papan kontrol** (mengikuti sketsa awal dan prototipe yang sudah disetujui):

- Bilah samping tipis di kiri (navigasi: Panggung, Preset, Pengaturan).
- Baris atas berisi kartu slot. Tiap kartu: nama (bisa diedit), saklar aktif, pratinjau, status ("Tayang di layar" atau "Siaga"), slider volume, tombol pilih file dan hapus.
- Tombol **+** besar di tengah untuk menambah slot.
- Dock di bawah untuk musik latar: tombol putar/jeda, nama file (placeholder "Belum ada lagu dipilih"), slider volume, opsi ulangi, tombol pilih lagu.
- Tombol **Tampilkan output** di pojok kanan atas.

**Output:** grid fullscreen tanpa elemen kontrol. Nama slot dan HUD hanya muncul sementara saat mouse bergerak atau tombol ditekan. Jika tidak ada slot aktif, tampil layar kosong dengan pesan singkat.

**Gaya visual:** kalem dan lembut supaya nyaman di mata selama acara berlangsung dan tidak mencolok bagi audiens. Hanya mode terang; tidak ada mode gelap dan tampilan tidak mengikuti pengaturan gelap sistem. Palet memakai latar putih kekuningan atau abu-abu sangat muda, kartu netral hangat, dan satu warna aksen pastel (biru kehijauan atau hijau sage) untuk menandai slot yang tayang. Hindari warna jenuh seperti kuning terang, merah, dan hitam pekat. Kontras teks tetap memenuhi WCAG AA, animasi halus dan singkat, serta menghormati pengaturan reduced motion. Layar output memakai latar abu-abu hangat yang terang, bukan hitam, supaya tidak menyilaukan dan tidak terlalu kontras di sekitar materi.

## 8. Teknologi dan Versi

Kebijakan: semua dependensi memakai **versi stabil terbaru saat proyek dibuat**, dikunci di lockfile, dan diperbarui berkala. Tabel berikut adalah versi acuan hasil pengecekan pada 1 Desember 2026.

| Komponen         | Versi terverifikasi (1 Des 2026)            | Keterangan                                                                                                      |
| ---------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Node.js          | 24 LTS (24.22.x)                            | Runtime pengembangan. Pantau rilis keamanan Node.                                                               |
| Electron         | 44.x (44.9.0 per 16 Okt 2026, Chromium 152) | Rilis mayor tiap 8 minggu, hanya 3 mayor terakhir yang didukung. Cek apakah seri 45 sudah rilis saat instalasi. |
| React            | 19.3.1                                      | Lapisan presentasi.                                                                                             |
| TypeScript       | 7.0.2 (7.1 masih beta)                      | Compiler native. Uji kompatibilitas plugin build sejak setup awal.                                              |
| Vite             | 8.2.x (8.2.6 memuat perbaikan keamanan)     | Bundler renderer. Pakai patch terbaru.                                                                          |
| Tailwind CSS     | 4.3.x atau lebih baru                       | Konfigurasi berbasis CSS.                                                                                       |
| pdfjs-dist       | 5.7.x atau lebih baru                       | Render PDF dan navigasi halaman (MVP).                                                                          |
| Zustand          | 5.0.16 (5.1.0 terindikasi sudah rilis)      | Store UI sebagai adapter ke use case.                                                                           |
| Zod              | 4.6.7                                       | Validasi data preset dan kontrak IPC.                                                                           |
| Vitest           | 5.1.x (5.1.2)                               | Pengujian unit dan integrasi.                                                                                   |
| pnpm             | 12.23.0                                     | Manajer paket. Seri 12.24 mulai tersedia sebagai next.                                                          |
| electron-builder | 26.18.x (27 masih alpha)                    | Installer Windows.                                                                                              |

**Catatan verifikasi.** Semua versi dicek pada 1 Desember 2026 lewat halaman paket npm atau halaman rilis proyek. Versi Vite, Tailwind, dan pdfjs-dist berasal dari catatan rilis atau katalog pihak ketiga, jadi konfirmasi ulang dengan `pnpm view <paket> version` sebelum dikunci di lockfile. Proses pembaruan: `pnpm outdated` berkala, Renovate atau Dependabot, dan uji ulang sebelum acara penting.

**Alat build.** `electron-vite` atau `vite-plugin-electron` untuk menyatukan main, preload, dan renderer. Pastikan kompatibel dengan Vite 8 saat setup. `electron-builder` untuk installer Windows.

## 9. Arsitektur (Clean Architecture)

### 9.1 Prinsip

- **Aturan dependensi:** dependensi hanya mengarah ke dalam. Presentation dan Infrastructure bergantung pada Application, Application bergantung pada Domain. Domain tidak mengenal React, Zustand, Electron, atau browser API.
- **Port dan adapter:** Application mendefinisikan interface (port) untuk hal-hal di luar logika bisnis (pemutar media, penyimpanan preset, dialog file, jendela output). Infrastructure menyediakan implementasinya (adapter).
- **Composition root:** satu tempat untuk merakit semua adapter dan use case (dependency injection manual, tanpa framework DI).
- **State UI bukan sumber kebenaran bisnis:** store Zustand hanya menjadi adapter yang menyimpan entitas domain dan memanggil use case.

### 9.2 Lapisan

| Lapisan          | Tanggung jawab                                                                      | Boleh bergantung pada |
| ---------------- | ----------------------------------------------------------------------------------- | --------------------- |
| Domain           | Entitas, value object, aturan bisnis, layanan domain murni                          | Tidak ada             |
| Application      | Use case, port (interface), DTO                                                     | Domain                |
| Infrastructure   | Adapter: Web Audio, elemen media HTML, PDF, file system via IPC, penyimpanan preset | Application, Domain   |
| Presentation     | Komponen React, hook, store Zustand, pintasan keyboard                              | Application, Domain   |
| Composition root | Merakit dependensi dan memulai aplikasi                                             | Semua lapisan         |

### 9.3 Proses Electron

- **Main process:** membuat jendela, menangani IPC, dialog file, akses file system, penyimpanan preset. Berisi logika platform saja.
- **Preload:** menyediakan API terbatas dan bertipe ke renderer lewat `contextBridge`.
- **Renderer:** seluruh aplikasi React. Tidak punya akses langsung ke Node.js.
- **Kontrak IPC bersama** (`shared/`) mendefinisikan nama kanal dan tipe pesan sehingga main dan renderer tidak saling menebak.

### 9.4 Struktur Folder

```text
mimbar/
├─ package.json
├─ pnpm-lock.yaml
├─ tsconfig.json
├─ electron.vite.config.ts
├─ electron-builder.yml
├─ src/
│  ├─ shared/
│  │  └─ ipc-contract.ts            # nama kanal + tipe request/response
│  ├─ main/
│  │  ├─ index.ts                   # entry main process
│  │  ├─ windows/main-window.ts     # pembuatan jendela + pengaturan keamanan
│  │  ├─ ipc/                       # handler IPC (dialog file, preset)
│  │  └─ infrastructure/
│  │     ├─ preset-file-store.ts    # baca/tulis preset JSON
│  │     └─ media-protocol.ts       # protokol khusus untuk file lokal
│  ├─ preload/
│  │  └─ index.ts                   # contextBridge API bertipe
│  └─ renderer/
│     ├─ index.html
│     └─ src/
│        ├─ domain/
│        │  ├─ entities/            # slot.ts, stage.ts, audio-channel.ts, preset.ts
│        │  ├─ value-objects/       # volume.ts, slot-id.ts, media-source.ts
│        │  ├─ services/            # layout-calculator.ts
│        │  └─ errors.ts
│        ├─ application/
│        │  ├─ use-cases/           # add-slot, remove-slot, rename-slot, toggle-slot,
│        │  │                       # set-slot-volume, assign-media, play-audio,
│        │  │                       # set-audio-volume, change-pdf-page, open-output, save-preset, load-preset
│        │  ├─ ports/               # media-player.port, audio-engine.port,
│        │  │                       # file-picker.port, preset-repository.port,
│        │  │                       # output-window.port
│        │  └─ dto/                 # bentuk data untuk UI
│        ├─ infrastructure/
│        │  ├─ audio/web-audio-engine.ts      # GainNode per slot + jalur musik
│        │  ├─ media/html-media-player.ts     # video, gambar
│        │  ├─ media/pdf-renderer.ts          # pdfjs-dist (render dan navigasi halaman)
│        │  ├─ platform/electron-file-picker.ts
│        │  ├─ platform/web-file-picker.ts    # fallback untuk mode web/dev
│        │  └─ persistence/
│        │     ├─ electron-preset-repository.ts
│        │     └─ memory-preset-repository.ts # untuk pengujian
│        ├─ presentation/
│        │  ├─ app/                 # App.tsx, providers, tema
│        │  ├─ features/
│        │  │  ├─ stage-board/      # papan kontrol + grid kartu
│        │  │  ├─ slot-card/        # kartu slot
│        │  │  ├─ audio-dock/       # dock musik latar
│        │  │  ├─ output-view/      # layar output + HUD
│        │  │  └─ presets/          # Fase 2
│        │  ├─ store/stage.store.ts # adapter Zustand ke use case
│        │  ├─ hooks/               # use-hotkeys, use-hud-visibility
│        │  └─ styles/
│        └─ composition-root.ts      # merakit port, adapter, use case
└─ tests/
   ├─ domain/                       # unit test entitas dan layanan
   ├─ application/                  # use case dengan port tiruan
   └─ e2e/                          # Playwright untuk Electron
```

## 10. Model Domain

**Entitas dan value object**

- **Slot:** `id`, `name`, `active`, `volume`, `media` (opsional), page (halaman aktif untuk PDF, mulai dari 1). Aturan: nama tidak boleh kosong, volume selalu valid, halaman tidak melewati jumlah halaman dokumen.
- **MediaSource:** jenis (`video`, `image`, `pdf`), nama file, referensi lokasi. Tidak menyimpan data biner.
- **Volume:** value object bernilai 0 sampai 100 (dibatasi otomatis).
- **AudioChannel:** jalur musik latar: `track` (opsional), `playing`, `volume`, `loop`.
- **Stage:** agregat utama berisi daftar Slot (1 sampai 6), AudioChannel, dan pengaturan layout. Seluruh aturan konsistensi (batas jumlah slot, slot terpilih) ada di sini.
- **Preset:** potret Stage yang dapat disimpan dan dimuat.

**Layanan domain**

- **LayoutCalculator:** menerima daftar slot aktif dan menghasilkan deskripsi layout (MVP: N kolom sama lebar). Strategi layout lain ditambahkan sebagai implementasi baru tanpa mengubah use case.

**Use case (Application)**

| Use case                                | Efek                                                                    |
| --------------------------------------- | ----------------------------------------------------------------------- |
| AddSlot / RemoveSlot / RenameSlot       | Mengubah daftar slot sesuai aturan Stage                                |
| ToggleSlot                              | Mengubah status aktif, memanggil MediaPlayer untuk memutar atau menjeda |
| SetSlotVolume                           | Memperbarui Volume dan meneruskannya ke AudioEngine                     |
| AssignMedia                             | Memilih file lewat FilePicker, memvalidasi jenis, memasang ke slot      |
| PlayAudio / PauseAudio / SetAudioVolume | Mengendalikan AudioChannel                                              |
| OpenOutput / CloseOutput                | Memanggil OutputWindowPort (MVP: overlay fullscreen)                    |
| SavePreset / LoadPreset                 | Via PresetRepository (Fase 2)                                           |

**Port utama**

- `MediaPlayerPort`: `load(slot)`, `play(slotId)`, `pause(slotId)`, `dispose(slotId)`.
- `AudioEnginePort`: `setSlotVolume(slotId, volume)`, `setChannelVolume(volume)`, `playChannel()`, `pauseChannel()`.
- `FilePickerPort`: `pickMedia()`, `pickAudio()`.
- `PresetRepositoryPort`: `list()`, `save(preset)`, `load(id)`, `remove(id)`.
- `OutputWindowPort`: `open()`, `close()`. Pada Fase 3 ditambah implementasi jendela terpisah per monitor.

## 11. Alur Data

1. Pengguna menekan saklar pada kartu slot atau angka pada keyboard.
2. Komponen memanggil aksi di `stage.store`, yang menjalankan use case `ToggleSlot`.
3. Use case mengubah Stage (domain), lalu memanggil `MediaPlayerPort` untuk memutar atau menjeda.
4. Store menerima Stage baru dan React merender ulang papan kontrol serta output.
5. `LayoutCalculator` menghitung layout grid dari slot aktif untuk output.

Alur file lokal: renderer meminta dialog lewat API preload, main process membuka dialog dan mengembalikan jalur file, lalu media dimuat melalui protokol khusus (misalnya `media://`) sehingga renderer tidak perlu akses langsung ke file system.

## 12. Keamanan Electron

- `contextIsolation: true`, `nodeIntegration: false`, dan `sandbox: true` untuk renderer.
- API preload minimal dan bertipe. Tidak mengekspos modul Node.js mentah.
- Content Security Policy ketat. Seluruh aset dikemas lokal, tidak memuat skrip atau font dari internet.
- Navigasi dan pembukaan jendela baru dibatasi (`will-navigate`, `setWindowOpenHandler`).
- Akses file hanya lewat jalur yang dipilih pengguna melalui dialog atau tersimpan di preset.
- Perbarui Electron secara berkala karena setiap rilis mayor membawa pembaruan Chromium.

## 13. Strategi Pengujian

- **Unit test domain** (Vitest): aturan Stage, Volume, batas jumlah slot, LayoutCalculator.
- **Test use case** dengan port tiruan (fake MediaPlayer, fake AudioEngine, memory repository) tanpa DOM.
- **Test komponen** untuk kartu slot dan HUD.
- **E2E** (Playwright untuk Electron): alur membuat slot, memilih file contoh, toggle, mengubah volume, membuka dan menutup output.
- **Uji lapangan:** gladi bersih di proyektor sungguhan dengan file asli sebelum acara.

## 14. Roadmap

| Tahap                  | Hasil                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1. Fondasi             | Proyek Electron + Vite + React + TypeScript, struktur folder, lint, format, CI sederhana                       |
| 2. Domain dan use case | Entitas, layanan layout, use case MVP, test unit                                                               |
| 3. Infrastruktur media | Adapter Web Audio, pemutar video dan gambar, penampil PDF dengan navigasi halaman, dialog file, protokol media |
| 4. UI MVP              | Papan kontrol, output fullscreen, HUD, pintasan keyboard                                                       |
| 5. Pengemasan          | Installer Windows, uji di perangkat sasaran, perbaikan                                                         |
| 6. Fase 2              | Preset acara, playlist musik, pilihan layout                                                                   |
| 7. Fase 3              | Multi-monitor, kontrol dari HP                                                                                 |

## 15. Risiko dan Mitigasi

| Risiko                                                        | Dampak                            | Mitigasi                                                                                                                      |
| ------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Autoplay diblokir                                             | Media tidak berbunyi saat acara   | Tombol "Tampilkan output" dan "Mulai acara" sebagai interaksi pertama pengguna. Di Electron, atur kebijakan autoplay jendela. |
| Codec video tidak didukung                                    | Video tidak terputar              | Uji format umum (H.264/AAC, VP9, WebM). Beri pesan galat dan saran konversi.                                                  |
| File berukuran besar membuat lag                              | Output patah-patah                | Batasi jumlah video aktif bersamaan, sarankan resolusi sesuai layar, uji pada laptop sasaran.                                 |
| Preset menunjuk file yang sudah dipindah                      | Slot kosong saat acara            | Validasi saat memuat preset dan tampilkan daftar file yang hilang.                                                            |
| Kompatibilitas toolchain versi terbaru (TypeScript 7, Vite 8) | Hambatan saat setup               | Jalankan typecheck dan build sejak tahap 1, kunci versi di lockfile.                                                          |
| Mode mirror memperlihatkan papan kontrol ke audiens           | Tampilan operator terlihat publik | HUD otomatis hilang, pintasan keyboard untuk operasi utama, dukungan jendela output terpisah pada Fase 3.                     |

## 16. Kriteria Penerimaan MVP

- Operator dapat membuat 3 slot, memilih file untuk masing-masing, dan menyalakan atau mematikan tiap slot dengan klik maupun keyboard.
- Output menampilkan tepat slot yang aktif dengan layout kolom sama lebar, dan menyesuaikan seketika saat slot dinyalakan atau dimatikan.
- Volume tiap slot dan musik latar dapat diatur terpisah dan terdengar berbeda sesuai pengaturan.
- Slot nonaktif tidak mengeluarkan suara.
- Aplikasi berjalan tanpa internet dan tetap stabil selama uji pemutaran minimal 2 jam.
- Cakupan test unit domain dan use case mencakup seluruh aturan pada bagian 10.
- Installer Windows dapat dipasang dan dijalankan di laptop sasaran.

* PDF dapat dibuka pada sebuah slot dan berpindah halaman lewat tombol dan keyboard tanpa mengganggu slot lain.

## 17. Keputusan atas Pertanyaan Awal

1. **Nama aplikasi:** MIMBAR.
2. **Format materi:** PDF paling utama, lalu gambar dan video. Prioritas dukungan mengikuti urutan ini.
3. **Pewaktu atau penanda per pemateri:** belum dibutuhkan, tidak masuk roadmap saat ini.
4. **Perangkat sasaran:** Windows saja.
