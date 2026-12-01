# MIMBAR

**MIMBAR** adalah aplikasi desktop offline untuk operator acara (forum, seminar, rapat besar) yang menampilkan beberapa sumber materi sekaligus (PDF, gambar, video) dalam satu layar terbagi (_split screen_), lengkap dengan jalur musik latar independen, preset acara, dukungan multi-monitor, dan kontrol jarak jauh dari HP melalui jaringan lokal.

---

## Fitur Utama

- **1–6 Slot Materi Independen:** Mendukung file **PDF** (dengan navigasi halaman langsung), **gambar** (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.bmp`, `.svg`), dan **video** (`.mp4`, `.webm`, `.mov`, `.mkv`, `.m4v` dengan _loop_ otomatis saat aktif).
- **Tata Letak Output Otomatis:**
  - **Kolom Sejajar** ($N$ slot aktif = $N$ kolom sama lebar)
  - **Grid** (penataan baris & kolom seimbang)
  - **Sorot Utama** (1 slot utama besar di kiri + slot pendukung di kanan)
- **Kontrol Audio Terpisah:** Volume `0–100%` per slot, jalur **Musik Latar** terpisah dengan dukungan **playlist** (multi-lagu, putar/jeda, ulangi, lanjut otomatis), serta pemilihan perangkat keluaran audio (`setSinkId`) per slot dan musik latar.
- **Layar Output & HUD Otomatis:** Output fullscreen berlatar abu-abu hangat terang dengan HUD kontrol yang muncul saat mouse bergerak atau tombol ditekan dan menghilang otomatis.
- **Multi-Monitor:** Mendukung tampilan output pada monitor kedua sebagai jendela terpisah atau fullscreen overlay pada layar yang sama.
- **Preset Acara:** Simpan dan muat ulang susunan slot, layout, volume, serta playlist musik latar (termasuk validasi file yang hilang).
- **Kontrol Jarak Jauh dari HP:** Server HTTP + WebSocket lokal bawaan untuk mengendalikan slot, volume, halaman PDF, musik latar, dan output melalui browser HP di jaringan Wi-Fi/LAN yang sama.
- **Keamanan & Offline Penuh:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, CSP ketat, worker PDF lokal (`pdfjs-dist`), dan akses file lokal terbatas via protokol `media://`.

---

## Prasyarat Sistem

- **OS Sasaran:** Windows 10 / 11 (x64)
- **Node.js:** v24 LTS atau lebih baru
- **pnpm:** v12 (dapat diaktifkan lewat Corepack)

Aktifkan `pnpm` bila belum terpasang:

```powershell
corepack enable pnpm
pnpm -v
```

---

## Cara Instalasi & Menjalankan

### 1. Pasang Dependensi

```powershell
pnpm install
```

> Jika `pnpm` meminta persetujuan skrip build (misalnya untuk `electron` atau `electron-winstaller`), jalankan:
>
> ```powershell
> pnpm approve-builds --all -y
> ```

### 2. Jalankan Mode Pengembangan

```powershell
pnpm dev
```

### 3. Verifikasi Kualitas Kode & Pengujian

```powershell
pnpm typecheck     # Pemeriksaan tipe TypeScript (tsc --noEmit)
pnpm lint          # Pemeriksaan linter (oxlint)
pnpm format:check  # Pemeriksaan format kode (Prettier)
pnpm test          # Menjalankan unit test (Vitest)
pnpm build         # Build produksi main, preload, dan renderer
```

### 4. Pengemasan Installer & Versi Portabel (Windows)

```powershell
pnpm package:win
```

Hasil build akan dibuat di folder `release/`:

- `release/MIMBAR Setup 0.1.0.exe` — Installer Windows (NSIS)
- `release/MIMBAR 0.1.0.exe` — Versi portabel
- `release/win-unpacked/MIMBAR.exe` — Aplikasi _unpacked_ siap jalan

---

## Pintasan Keyboard

| Tombol    | Fungsi                                                        |
| --------- | ------------------------------------------------------------- |
| `1` – `6` | Aktifkan / nonaktifkan slot ke-1 sampai ke-6                  |
| `N`       | Putar / jeda musik latar                                      |
| `↑` / `↓` | Naikkan / turunkan volume slot terpilih (±5%)                 |
| `←` / `→` | Pindah halaman PDF sebelumnya / berikutnya pada slot terpilih |
| `F`       | Buka / tutup layar output                                     |
| `Esc`     | Tutup layar output                                            |

---

## Struktur Proyek (Clean Architecture)

Proyek ini memisahkan logika bisnis inti dari Electron, React, dan API browser agar mudah diuji dan dikembangkan:

```text
mimbar/
├─ .github/workflows/ci.yml           # Pipeline CI (typecheck, lint, format, test, build)
├─ .oxlintrc.json                     # Konfigurasi oxlint (TypeScript & React)
├─ .prettierrc / .prettierignore      # Konfigurasi Prettier
├─ electron.vite.config.ts            # Konfigurasi electron-vite (main, preload, renderer)
├─ electron-builder.yml               # Konfigurasi installer Windows (NSIS & portable)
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
│  │  │  └─ remote-handlers.ts        # Handler server kontrol jarak jauh
│  │  └─ infrastructure/
│  │     ├─ media-protocol.ts         # Protokol khusus media:// dengan allowlist & HTTP Range
│  │     ├─ preset-file-store.ts      # Penyimpanan preset JSON tervalidasi Zod
│  │     └─ remote-server.ts          # Server HTTP + WebSocket lokal untuk kontrol dari HP
│  ├─ preload/
│  │  └─ index.ts                     # contextBridge API minimal & bertipe (window.mimbarApi)
│  └─ renderer/
│     ├─ index.html                   # Entry HTML dengan Content Security Policy ketat
│     └─ src/
│        ├─ main.tsx                  # Mount React root
│        ├─ env.d.ts                  # Deklarasi tipe global Vite & mimbarApi
│        ├─ composition-root.ts       # Merakit seluruh port, adapter, dan kalkulator layout
│        ├─ domain/                   # Lapisan Domain (murni, tanpa React/Electron/DOM)
│        │  ├─ errors.ts              # Definisi error domain
│        │  ├─ entities/
│        │  │  ├─ audio-channel.ts    # Entitas jalur musik latar & playlist
│        │  │  ├─ preset.ts           # Tipe potret preset acara
│        │  │  ├─ slot.ts             # Entitas slot materi, volume, halaman PDF, perangkat audio
│        │  │  └─ stage.ts            # Agregat utama panggung (1–6 slot, layout, audio, output)
│        │  ├─ value-objects/
│        │  │  ├─ media-source.ts     # Value object sumber media (pdf, image, video)
│        │  │  ├─ slot-id.ts          # Value object ID slot
│        │  │  └─ volume.ts           # Value object volume (0–100)
│        │  └─ services/
│        │     └─ layout-calculator.ts # Kalkulasi tata letak (columns, grid, spotlight)
│        ├─ application/              # Lapisan Application (use case, port, DTO)
│        │  ├─ dto/stage.dto.ts       # Pemetaan Stage domain ke DTO UI
│        │  ├─ ports/                 # Interface port (audio, media, file picker, output, preset)
│        │  └─ use-cases/             # Use case: slot, media, PDF, audio, layout, output, preset
│        ├─ infrastructure/           # Lapisan Infrastructure (implementasi port)
│        │  ├─ audio/web-audio-engine.ts
│        │  ├─ media/
│        │  │  ├─ html-media-player.ts
│        │  │  └─ pdf-renderer.ts
│        │  ├─ persistence/
│        │  │  ├─ electron-preset-repository.ts
│        │  │  └─ memory-preset-repository.ts
│        │  └─ platform/
│        │     ├─ electron-file-picker.ts
│        │     ├─ electron-output-window.ts
│        │     ├─ overlay-output-window.ts
│        │     └─ web-file-picker.ts
│        └─ presentation/             # Lapisan Presentation (React UI, hooks, Zustand)
│           ├─ app/App.tsx            # Shell navigasi & routing mode output eksternal
│           ├─ components/SlotMediaViewport.tsx
│           ├─ features/
│           │  ├─ audio-dock/AudioDock.tsx
│           │  ├─ output-view/
│           │  │  ├─ ExternalOutputApp.tsx
│           │  │  └─ OutputView.tsx
│           │  ├─ presets/PresetsView.tsx
│           │  ├─ settings/SettingsView.tsx
│           │  ├─ slot-card/SlotCard.tsx
│           │  └─ stage-board/StageBoard.tsx
│           ├─ hooks/
│           │  ├─ use-hotkeys.ts
│           │  └─ use-hud-visibility.ts
│           ├─ store/stage.store.ts   # Adapter Zustand yang memanggil use case
│           └─ styles/index.css       # Tema mode terang kalem (Tailwind CSS 4)
└─ tests/
   ├─ domain/                         # Unit test domain (Slot, Stage, Volume, Playlist, Layout)
   ├─ application/                    # Test use case dengan port tiruan
   └─ infrastructure/                 # Test media:// protocol, preset store, & remote WebSocket
```
