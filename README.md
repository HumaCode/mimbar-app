<div align="center">
  <img src="build/icon.png" alt="MIMBAR Logo" width="88" height="88" />
  <h1>MIMBAR</h1>
  <p>
    <strong>Multimedia Interaktif Manajemen Bahan Acara Resmi</strong>
  </p>
  <p>
    Aplikasi Multimedia Split-Layar Offline untuk Operator Acara, Forum, Seminar &amp; Rapat Besar
  </p>
  <p>
    <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20Linux-4C7C73?style=flat-square" alt="Platform Windows | Linux" />
    <img src="https://img.shields.io/badge/Electron-45-272724?style=flat-square&logo=electron&logoColor=white" alt="Electron 45" />
    <img src="https://img.shields.io/badge/React-19-4C7C73?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-272724?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript Strict" />
    <img src="https://img.shields.io/badge/Mode-100%25%20Offline-4C7C73?style=flat-square" alt="100% Offline" />
  </p>
</div>

---

**MIMBAR** (_Multimedia Interaktif Manajemen Bahan Acara Resmi_) memisahkan **Papan Kontrol Operator** (di layar laptop) dengan **Layar Output Audiens** (di proyektor / TV / monitor kedua), sehingga operator dapat menyiapkan materi PDF, gambar, video, volume, serta musik latar tanpa terlihat oleh peserta acara.

---

## ✨ Fitur Utama

| Fitur                                  | Ringkasan                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1–6 Slot Materi Independen**         | Mendukung **PDF** (navigasi halaman cepat dengan cache 36 halaman, _prefetch_ berurutan, tombol panah ikon, & **Presenter View `⛶ Perbesar`** di sisi operator dengan 2 pratinjau halaman berikutnya), **Gambar** (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.bmp`, `.svg`), dan **Video** (`.mp4`, `.webm`, `.mov`, `.mkv`, `.m4v` dengan **bar durasi**, tombol **⏮ Ulang**, _loop_ otomatis, & **Autoplay: Off / On**). |
| **Ambil Materi dari Link (`+ Link`)**  | Tempel link **Google Drive / Docs / Slides / Sheets** (otomatis terunduh sebagai PDF/Gambar/Video), **YouTube** (streaming langsung + **⬇ Unduh Offline** kualitas HD hingga **1080p/720p**), maupun video publik **TikTok & Instagram** langsung ke slot.                                                                                                                                                                  |
| **4 Mode Tata Letak & Transisi Halus** | **Layar Tunggal** (dengan efek _crossfade_ mulus antar layar), **Kolom Sejajar** ($N$ slot aktif = $N$ kolom sama lebar), **Grid** seimbang, dan **Sorot Utama** (1 slot utama besar + slot pendukung) tampil fullscreen penuh di proyektor.                                                                                                                                                                                |
| **Musik Latar, Playlist & YouTube**    | Jalur **Musik Latar** terpisah (ikon piringan hitam berputar, bar durasi, **⏮ Ulang**, **Ulangi**, `setSinkId`) yang mendukung file audio lokal maupun **link YouTube** (audio tersembunyi + **⬇ Unduh Offline** non-blocking dengan auto-update `yt-dlp` agar bebas iklan & stabil offline).                                                                                                                               |
| **Multi-Monitor & Mode Extend**        | Saat terhubung ke proyektor/HDMI (mode **Extend**), output tampil fullscreen bersih di proyektor sementara laptop tetap menampilkan Papan Kontrol.                                                                                                                                                                                                                                                                          |
| **Latar Belakang Saat Slot Kosong**    | Otomatis menampilkan wallpaper desktop **Windows & Linux** (GNOME, Cinnamon, MATE, XFCE, KDE) atau gambar latar kustom HD maupun **video banner bergerak (MP4/WebM, loop tanpa suara)**, bisa **diseret (drag & drop)** ke kotak pratinjau, lengkap dengan tombol **Muat ulang wallpaper** dan **Reset**.                                                                                                                   |
| **Preset, File Unduhan & Panduan**     | Simpan/muat preset dalam JSON — kini **ikut menyimpan pengaturan tayangan** (teks berjalan, label hitung mundur, durasi timer, mode Blank) tanpa ikut menayangkannya. Kelola hasil unduhan di menu **File Unduhan** (folder per preset, **Preview**, **Download**, **Hapus**), serta menu **Cara Penggunaan** interaktif (checklist persiapan, simulator, penjelajah pintasan, FAQ).                                        |
| **Remote Control via HP (Wi-Fi/LAN)**  | Server HTTP + WebSocket lokal (`port 4120`) dengan **QR code** dan **token akses** di Pengaturan. Tampilan HP modern (tab **Panggung / Tayangan / Musik**) untuk slot, halaman PDF, tata letak, **BLANK/FREEZE**, timer, hitung mundur, teks berjalan, rundown, dan musik latar.                                                                                                                                            |
| **Rundown Acara**                      | Susun urutan sesi (judul, preset, durasi, catatan operator). Tombol **Sesi berikutnya** memuat preset sesi itu secara otomatis dan menyetel durasi timer pembicara — bisa juga dari HP.                                                                                                                                                                                                                                     |
| **Fitur Tayangan (Opsional)**          | Bisa diaktifkan satu per satu di Pengaturan: **Teks Berjalan** (isi & kecepatan bisa diubah), **Hitung Mundur**, **Timer Pembicara** (bisa tampil di proyektor), dan **Blank / Freeze** layar darurat.                                                                                                                                                                                                                      |
| **Drag & Drop**                        | Seret file materi ke kartu slot, file audio (bisa banyak sekaligus) ke bar **Musik Latar**, dan gambar/video ke kotak latar di Pengaturan. Tombol **Kosongkan** membersihkan materi tanpa menghapus slotnya.                                                                                                                                                                                                                |
| **Keamanan & Offline Utama**           | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, CSP ketat, worker PDF lokal (`pdfjs-dist`), protokol `media://` terbatas, serta server loopback internal (`127.0.0.1`) di mode produksi agar embed YouTube tetap berjalan lancar.                                                                                                                                                                      |

---

## 🖼️ Tampilan Aplikasi

<div align="center">
  <img src="spesifikasi/interface/1.png" alt="Papan Kontrol Panggung MIMBAR" width="100%" />
  <p><em><strong>Papan Kontrol Panggung</strong> — Mengatur hingga 6 slot materi (PDF, Gambar, Video, Link/YouTube), 4 mode tata letak, bar durasi, volume per slot, dan Musik Latar.</em></p>
</div>

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="spesifikasi/interface/2.png" alt="Preset Acara" width="100%" />
      <br />
      <strong>Preset Acara</strong>
      <br />
      <sub>Simpan dan muat ulang susunan panggung beserta tata letaknya dalam sekali klik.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="spesifikasi/interface/3.png" alt="File Unduhan" width="100%" />
      <br />
      <strong>Manajemen File Unduhan</strong>
      <br />
      <sub>Kelola materi &amp; video offline yang terkelompok otomatis per folder preset (Preview, Download, &amp; Hapus).</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="spesifikasi/interface/4.png" alt="Pengaturan Aplikasi" width="100%" />
      <br />
      <strong>Pengaturan Multi-Monitor, Remote &amp; Audio</strong>
      <br />
      <sub>Pilih layar proyektor, latar belakang saat slot kosong, aktifkan Remote HP (Wi-Fi/LAN), dan arahkan keluaran audio.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="spesifikasi/interface/5.png" alt="Cara Penggunaan MIMBAR" width="100%" />
      <br />
      <strong>Panduan Interaktif</strong>
      <br />
      <sub>Dokumentasi lengkap dan visual untuk operator acara langsung di dalam aplikasi.</sub>
    </td>
  </tr>
</table>

---

## 📦 Instalasi untuk Pengguna (Tanpa Coding)

Pilih panduan sesuai sistem operasi laptop yang akan digunakan:

### 🪟 Windows (10 / 11 — 64-bit)

Unduh installer dari halaman [GitHub Releases](https://github.com/HumaCode/mimbar-app/releases) (atau hasil build di folder `release/`):

1. **Cara 1 — Installer (`MIMBAR.Setup.1.3.0.exe`)** _(Disarankan)_
   - Klik dua kali **`MIMBAR.Setup.1.3.0.exe`**.
   - Ikuti wizard instalasi (bisa memilih folder tujuan dan membuat shortcut di Desktop / Start Menu).
2. **Cara 2 — Portable (`MIMBAR.1.3.0.exe`)**
   - Salin file **`MIMBAR.1.3.0.exe`** ke folder mana saja atau flashdisk, lalu klik dua kali untuk langsung menjalankan tanpa instalasi.

> [!NOTE]
> Jika muncul peringatan **Windows SmartScreen** (_"Windows protected your PC"_) saat pertama kali membuka aplikasi, klik **More info** lalu pilih **Run anyway**.

---

### 🐧 Linux (Ubuntu, Debian, Mint, Fedora, Arch, dll.)

Unduh paket Linux langsung dari [GitHub Releases](https://github.com/HumaCode/mimbar-app/releases) (atau hasil build di `release/`):

1. **Cara 1 — Paket `.deb` (Ubuntu / Debian / Linux Mint)** _(Disarankan)_

   Unduh cepat dengan `aria2c` (multi-koneksi) lalu pasang dengan `dpkg`:

   ```bash
   sudo apt install aria2 -y
   aria2c -x 8 -s 8 https://github.com/HumaCode/mimbar-app/releases/download/v1.3.0/mimbar_1.3.0_amd64.deb
   sudo dpkg -i mimbar_1.3.0_amd64.deb
   ```

   > Atau jika mengunduh dengan `wget` / melanjutkan unduhan yang terputus:
   >
   > ```bash
   > wget -c https://github.com/HumaCode/mimbar-app/releases/download/v1.3.0/mimbar_1.3.0_amd64.deb
   > sudo apt install ./mimbar_1.3.0_amd64.deb
   > ```

   Setelah terpasang, buka **MIMBAR** dari menu aplikasi atau jalankan `mimbar` di terminal.

2. **Cara 2 — AppImage (Semua Distro, Tanpa Install)**

   ```bash
   aria2c -x 8 -s 8 https://github.com/HumaCode/mimbar-app/releases/download/v1.3.0/MIMBAR-1.3.0.AppImage
   chmod +x MIMBAR-1.3.0.AppImage
   ./MIMBAR-1.3.0.AppImage
   ```

   > Jika distro Anda (misalnya Ubuntu 22.04/24.04) belum menyertakan FUSE untuk AppImage, pasang `libfuse2` atau jalankan dengan `--appimage-extract-and-run`:
   >
   > ```bash
   > ./MIMBAR-1.3.0.AppImage --appimage-extract-and-run
   > ```

> [!TIP]
> **Tips Presentasi dengan Proyektor (HDMI):**
> Gunakan mode layar **Extend** (di Windows tekan `Win + P` → pilih **Extend**; di Linux tekan `Super + P` atau masuk ke **Displays** → **Join Displays**), **jangan Duplicate/Mirror**, agar Papan Kontrol Operator tetap di laptop dan proyektor hanya menayangkan materi output secara fullscreen.

---

## 🛠️ Panduan Developer (Build dari Source)

### Prasyarat

- **Node.js:** v24 LTS atau lebih baru
- **pnpm:** v12 (aktifkan lewat Corepack bila belum tersedia)

```bash
corepack enable pnpm
pnpm -v
```

### 1. Pasang Dependensi & Jalankan Mode Pengembangan

```bash
pnpm install
pnpm dev
```

> Jika `pnpm` meminta persetujuan skrip build (misalnya untuk `electron` atau `electron-winstaller`), jalankan:
>
> ```bash
> pnpm approve-builds --all -y
> ```

> [!IMPORTANT]
> Perubahan pada proses **main** atau **preload** (misalnya IPC baru, server remote) baru berlaku setelah `pnpm dev` dihentikan lalu dijalankan ulang. Untuk remote HP, pindai ulang QR code setelah restart karena token berganti.

### 2. Verifikasi Kualitas Kode & Pengujian

```bash
pnpm typecheck     # Pemeriksaan tipe TypeScript (tsc --noEmit)
pnpm lint          # Pemeriksaan linter (oxlint)
pnpm format:check  # Pemeriksaan format kode (Prettier)
pnpm test          # Menjalankan unit test (Vitest)
pnpm test:e2e      # Uji end-to-end aplikasi Electron asli (membuka jendela MIMBAR ±1 menit)
pnpm build         # Build produksi main, preload, dan renderer
```

### 3. Build Installer Produksi

| Target OS   | Perintah             | Output di `release/`                         | Jalankan di        |
| ----------- | -------------------- | -------------------------------------------- | ------------------ |
| **Windows** | `pnpm package:win`   | `MIMBAR Setup 1.3.0.exe`, `MIMBAR 1.3.0.exe` | Windows            |
| **Linux**   | `pnpm package:linux` | `*.AppImage`, `*.deb`                        | Linux / WSL Ubuntu |

---

## ⌨️ Pintasan Keyboard

| Tombol          | Fungsi                                                         |
| --------------- | -------------------------------------------------------------- |
| `1` – `6`       | Aktifkan / nonaktifkan slot ke-1 sampai ke-6                   |
| `N`             | Putar / jeda musik latar                                       |
| `Spasi`         | Putar / jeda video pada slot terpilih                          |
| `↑` / `↓`       | Naikkan / turunkan volume video slot terpilih (±5%)            |
| `←` / `→`       | Pindah halaman PDF sebelumnya / berikutnya pada slot terpilih  |
| `+` / `−` / `0` | Perbesar, perkecil, atau reset tampilan slot ke 100%           |
| `F`             | Buka / tutup layar output                                      |
| `B`             | Blank — tutup layar output (bila fitur Blank/Freeze aktif)     |
| `Z`             | Freeze — tahan tampilan output (bila fitur Blank/Freeze aktif) |
| `Esc`           | Tutup layar output                                             |

---

<details>
<summary><strong>🗂️ Struktur Proyek (Clean Architecture)</strong> — klik untuk melihat detail folder</summary>

Proyek ini memisahkan logika bisnis inti dari Electron, React, dan API browser agar mudah diuji dan dikembangkan:

```text
mimbar/
├─ .github/workflows/ci.yml           # Pipeline CI (typecheck, lint, format, test, build)
├─ .github/workflows/release.yml      # Pipeline rilis otomatis Windows & Linux saat push tag v*
├─ .oxlintrc.json                     # Konfigurasi oxlint (TypeScript & React)
├─ .prettierrc / .prettierignore      # Konfigurasi Prettier
├─ electron.vite.config.ts            # Konfigurasi electron-vite (main, preload, renderer)
├─ electron-builder.yml               # Konfigurasi installer Windows (NSIS/portable) & Linux (AppImage/deb)
├─ package.json                       # Skrip & dependensi proyek
├─ pnpm-workspace.yaml                # Pengaturan build scripts pnpm
├─ tsconfig.json                      # Konfigurasi TypeScript (strict mode)
├─ vitest.config.ts                   # Konfigurasi Vitest
├─ src/
│  ├─ shared/
│  │  └─ ipc-contract.ts              # Kontrak kanal & tipe IPC bersama (main <-> renderer)
│  ├─ main/
│  │  ├─ index.ts                     # Entry point Electron main process
│  │  ├─ windows/
│  │  │  ├─ main-window.ts            # Jendela papan kontrol utama + pengaturan keamanan
│  │  │  └─ output-window.ts          # Pengelola jendela output monitor kedua
│  │  ├─ ipc/
│  │  │  ├─ dialog-handlers.ts        # Handler dialog pilih materi & audio/playlist
│  │  │  ├─ display-handlers.ts       # Handler daftar layar & sinkronisasi output
│  │  │  ├─ preset-handlers.ts        # Handler baca/tulis/validasi file preset
│  │  │  ├─ remote-handlers.ts        # Handler server kontrol jarak jauh
│  │  │  └─ youtube-handlers.ts       # Handler metadata & unduhan audio YouTube
│  │  └─ infrastructure/
│  │     ├─ desktop-wallpaper.ts      # Pembaca wallpaper desktop Windows & Linux
│  │     ├─ downloaded-files-service.ts # Layanan folder preset, preview, ekspor & hapus file unduhan
│  │     ├─ gdrive-downloader.ts      # Pengunduh file Google Drive & Docs/Slides/Sheets
│  │     ├─ media-file-utils.ts       # Deteksi magic header, ekstensi & tipe media
│  │     ├─ media-link-service.ts     # Router link & pengunduh video YouTube HD / TikTok / IG
│  │     ├─ media-protocol.ts         # Protokol khusus media:// dengan allowlist & HTTP Range
│  │     ├─ preset-file-store.ts      # Penyimpanan preset JSON tervalidasi Zod
│  │     ├─ output-background-store.ts # Penyimpanan latar output (gambar/video) yang bertahan setelah restart
│  │     ├─ remote-command-schema.ts  # Validasi Zod untuk perintah dari remote HP
│  │     ├─ remote-page.ts            # Halaman web remote HP (tanpa dependensi luar)
│  │     ├─ remote-server.ts          # Server HTTP + WebSocket lokal (token akses) untuk kontrol dari HP
│  │     ├─ renderer-server.ts        # Server loopback internal 127.0.0.1 untuk renderer produksi
│  │     └─ youtube-service.ts        # Pengambil info & pengelola yt-dlp / ffmpeg statis
│  ├─ preload/
│  │  └─ index.ts                     # contextBridge API minimal & bertipe (window.mimbarApi)
│  └─ renderer/
│     ├─ index.html                   # Entry HTML dengan Content Security Policy ketat
│     └─ src/
│        ├─ main.tsx                  # Mount React root
│        ├─ env.d.ts                  # Deklarasi tipe global Vite & mimbarApi
│        ├─ composition-root.ts       # Merakit seluruh port, adapter, dan kalkulator layout
│        ├─ domain/                   # Lapisan Domain (murni, tanpa React/Electron/DOM)
│        ├─ application/              # Lapisan Application (use case, port, DTO)
│        ├─ infrastructure/           # Lapisan Infrastructure (audio, pdf-renderer, persistence, platform)
│        └─ presentation/             # Lapisan Presentation (React UI, hooks, modular Zustand store slices)
└─ tests/
   ├─ domain/                         # Unit test domain (Slot, Stage, Volume, Playlist, Layout)
   ├─ application/                    # Test use case dengan port tiruan
   └─ infrastructure/                 # Test media:// protocol, preset store, & remote WebSocket
```

</details>
