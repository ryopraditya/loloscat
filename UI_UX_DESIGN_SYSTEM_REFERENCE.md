# 🎨 MariMain / QuizBrawl — UI/UX Design System & Architecture Reference

> **Dokumen Referensi Desain & Interaksi**  
> Dibuat sebagai *blueprint* dan acuan standar UI/UX untuk membangun aplikasi edukasi, gamifikasi, maupun produk digital interaktif modern berbasis **Tactile / Neo-Brutalist Soft** yang *playful*, berenergi, berkontras tinggi, dan *classroom-ready*.

---

## 📑 Daftar Isi
1. [Filosofi & Prinsip Utama Desain](#1-filosofi--prinsip-utama-desain)
2. [Design Tokens & Pondasi Visual](#2-design-tokens--pondasi-visual)
3. [Tipografi & Matematika](#3-tipografi--matematika)
4. [Sistem Komponen Inti (Component Library)](#4-sistem-komponen-inti-component-library)
5. [Pola Interaksi Game (Gamification UX Patterns)](#5-pola-interaksi-game-gamification-ux-patterns)
6. [Alur Guru & Manajemen Sesi (Teacher Workflow UX)](#6-alur-guru--manajemen-sesi-teacher-workflow-ux)
7. [Sensory Feedback (Suara, Animasi, & Keyboard UX)](#7-sensory-feedback-suara-animasi--keyboard-ux)
8. [Panduan Replikasi untuk Project Baru](#8-panduan-replikasi-untuk-project-baru)

---

## 1. Filosofi & Prinsip Utama Desain

### 🎯 *"A Game with Teacher Controls, Not a Dashboard with Game Features"*
Banyak aplikasi edukasi terlihat kaku seperti dashboard admin SaaS biasa yang disisipi kuis mini. MariMain membalik paradigma tersebut:
- **Layar Gameplay adalah Bintang Utama**: Memiliki energi visual tinggi, warna kontras, tombol taktil 3D, dan tipografi besar yang dapat dibaca jelas dari jarak 5–10 meter di layar proyektor kelas.
- **Layar Persiapan/Admin Bersifat Tenang & Fungsional**: Manajemen bank soal, histori, dan analitik dibuat rapi, terstruktur, dan elegan tanpa distraksi animasi berlebihan.

### 🌟 4 Pilar Karakter Visual
1. **Playful & Energetik**: Menimbulkan rasa gembira dan antusiasme kompetitif siswa (inspirasi: Blooket & Gimkit).
2. **Tactile (Terasa Fisik & Nyata)**: Tombol dan kartu memiliki border tebal dan bayangan solid offset 3D yang memberikan efek "menekan tombol fisik".
3. **Classroom-First & Proyektor-Ready**: Menggunakan warna latar *warm off-white* dan teks *deep navy* berkontras tinggi (menghindari silau putih 100% dan tidak mudah pudar pada proyektor VGA/HDMI).
4. **100% Offline-First & Zero Latency**: Semua transisi instan, animasi dieksekusi di *client-side* 60fps tanpa jeda loading jaringan.

---

## 2. Design Tokens & Pondasi Visual

### A. Palet Warna (Color System)
MariMain menggunakan skema warna berbasis semantic yang terdefinisi di `tailwind.config.js`:

```javascript
colors: {
  // Brand & Action Colors
  coral: {
    DEFAULT: '#FF6B5B',   // Aksi utama, tombol primer, mode Battle Board, kartu salah
    light: '#FFEAE7',     // Background highlight alert/badge
    dark: '#D94D3E',      // Shadow 3D coral
  },
  teal: {
    DEFAULT: '#1FB6A6',   // Aksi positif, tombol tambah, akurasi tinggi, mode Speed Math
    light: '#E2F7F5',     // Background badge sukses
    dark: '#13776C',      // Shadow 3D teal
  },
  mustard: {
    DEFAULT: '#FFC145',   // Hadiah, poin, jackpot, juara 1, mode Duel
    light: '#FFF6E0',     // Highlight background
    dark: '#B57D0D',      // Shadow 3D mustard
  },

  // Foundation & Neutrals
  navy: {
    DEFAULT: '#1E1E2E',   // Warna teks utama, border solid, dark surface
    light: '#38384E',     // Header dark / sub-text dark
    muted: '#5E5E72',     // Sub-judul, metadata, secondary label
  },
  'off-white': '#FAF7F2', // Background kanvas aplikasi (hangat & nyaman di mata)

  // Surface Canvas
  surface: {
    DEFAULT: '#FFFFFF',   // Kartu putih bersih
    variant: '#F2EFE8',   // Kartu abu-hangat sekunder / panel input
    dark: '#1E1E2E',
    'dark-variant': '#28283C',
  },

  // Team Palette (Identitas Tim Kelas)
  team: {
    coral: '#FF6B5B',     // Tim 1 / Merah Karang
    teal: '#1FB6A6',      // Tim 2 / Hijau Laut
    yellow: '#FFC145',    // Tim 3 / Kuning Emas
    purple: '#845EC2',    // Tim 4 / Ungu Royal
    blue: '#0284C7',      // Tim 5 / Biru Langit
    orange: '#E15B3E',    // Tim 6 / Oranye Api
  }
}
```

### B. Bayangan Taktil (Tactile 3D Shadows)
Ciri khas neo-brutalist halus MariMain adalah tidak menggunakan *blur shadow* biasa, melainkan **solid offset shadow**:

```javascript
boxShadow: {
  'tactile': '0 4px 0 0 #1E1E2E',         // Kartu standar & panel gameplay
  'tactile-lg': '0 6px 0 0 #1E1E2E',      // Modal dialog & banner hero
  'tactile-sm': '0 2px 0 0 #1E1E2E',      // Button kecil, badge, chip
  'tactile-pressed': '0 1px 0 0 #1E1E2E', // Keadaan tombol saat ditekan (active)
  'tactile-coral': '0 4px 0 0 #D94D3E',   // Bayangan tombol Coral
  'tactile-teal': '0 4px 0 0 #13776C',    // Bayangan tombol Teal
  'tactile-mustard': '0 4px 0 0 #B57D0D', // Bayangan tombol Mustard
}
```

### C. Radius Sudut (Border Radius)
```javascript
borderRadius: {
  'tactile': '18px',     // Kartu standar, kotak soal
  'tactile-lg': '24px',  // Panel container, scoreboard
  'tactile-hero': '28px',// Modal, kartu pemenang, hero card
}
```

---

## 3. Tipografi & Matematika

MariMain membagi tipografi menjadi 2 peran tegas:

| Jenis Font | Nama Font | Penggunaan | Alasan Pemilihan |
| :--- | :--- | :--- | :--- |
| **Display / Game** | `"Baloo 2"` (Google Fonts) | Judul hero, skor angka, nama game, event reward, banner turn | Memiliki angka tebal yang bulat, ceria, tegas, dan sangat mudah terbaca dari jarak jauh. |
| **Body / UI Sans** | `Inter` (system-ui fallback) | Pembahasan soal, penjelasan konsep, label form, tabel analitik | Netral, jernih, *x-height* proporsional, tidak membuat mata lelah saat membaca teks teknis. |
| **Math Engine** | `KaTeX` (LaTeX Render) | Rumus pecahan $\frac{a}{b}$, akar $\sqrt{x}$, pangkat $x^n$, matriks | Rendering instan tanpa font eksternal berat, mendukung formula matematika kompleks. |

---

## 4. Sistem Komponen Inti (Component Library)

### 1. Tactile Button (`Button.tsx`)
Tombol interaktif dengan transisi elevasi fisik saat ditekan:
- **Default State**: `border-2 border-navy shadow-tactile`
- **Hover State**: `hover:-translate-y-0.5`
- **Active / Pressed State**: `active:translate-y-1 active:shadow-tactile-pressed`

```tsx
<button className="px-5 py-3 rounded-2xl bg-coral text-white font-display font-black border-2 border-navy shadow-tactile hover:-translate-y-0.5 active:translate-y-1 active:shadow-tactile-pressed transition-all">
  Mulai Permainan 🚀
</button>
```

### 2. Portaled Modal (`Modal.tsx`)
Menggunakan **React Portal** (`createPortal(..., document.body)`) untuk menghindari *CSS Stacking Context Trapping* (seperti efek blur navbar).
- Menggunakan `z-[9999]` dan backdrop gelap `bg-navy/70 backdrop-blur-sm`.
- Mengatur container dialog ke `max-h-[92vh] flex flex-col` dengan body `overflow-y-auto` sehingga konten tidak pernah terpotong layar proyektor.

### 3. Dynamic Scoreboard (`Scoreboard.tsx`)
- Kartu tim tersusun horizontal atau grid adaptif.
- Tim yang sedang aktif mendapat animasi ring berkedip `ring-4 ring-coral scale-105 shadow-tactile`.
- Menampilkan skor, avatar maskot tim, streak multiplier, dan tombol penyesuaian skor manual (+/- 50, 100).

### 4. Interactive Math Text (`MathText.tsx`)
Komponen pintar yang memecah teks biasa dan sintaks LaTeX (`$...$` atau `$$...$$`), merender KaTeX secara aman dengan proteksi overflow `overflow-x-auto`.

---

## 5. Pola Interaksi Game (Gamification UX Patterns)

### A. Battle Board Grid (Taktik Kotak Angka)
- Grid kartu 12–30 kotak angka (`1, 2, 3...`).
- **Tile State Progress**:
  - `Closed`: Kotak angka solid dengan border tebal siap dipilih.
  - `Active/Revealed`: Soal terbuka.
  - `Completed`: Warna kotak berubah menjadi warna tim yang berhasil menjawab benar.
  - `Mystery Event`: Ikon peti misteri / bom / bintang muncul setelah soal diselesaikan.

### B. Multiple Choice & Direct Feedback UX
Pada modal pertanyaan:
1. Pilihan A, B, C, D disusun dalam kartu besar 2 kolom.
2. Ketika siswa memilih:
   - **Jawaban Benar**: Kartu berubah menjadi hijau emerald `bg-emerald-100 border-emerald-600`, memicu efek konfeti dan audio lonceng kemenangan (*correct chime*).
   - **Jawaban Salah**: Kartu berubah menjadi merah karang `bg-red-100 border-red-500`, kunci jawaban asli ditandai hijau, dan tombol pembahasan dibuka otomatis.
3. Tombol aksi `Klaim & Lanjut` berada di posisi tetap (*sticky/bottom modal*) tanpa perlu scroll.

### C. Fullscreen-First Gameplay Experience
- Menggunakan `100dvh` / `max-h-screen` dan `overflow-y-auto`.
- Dilengkapi tombol **Layar Penuh (Fullscreen Toggle)** di header atas menggunakan Browser Fullscreen API (`document.documentElement.requestFullscreen()`), menyembunyikan browser toolbar agar fokus kelas 100% ke permainan.

---

## 6. Alur Guru & Manajemen Sesi (Teacher Workflow UX)

```mermaid
graph TD
    A["📚 Pilih Bank Soal"] --> B["🎮 Langkah 1: Pilih Mode & Preset"]
    B --> C["👥 Langkah 2: Tim & Aturan Main"]
    C --> D["⚡ Langkah 3: Simpan / Gunakan Template"]
    D --> E["🎯 Gameplay Interaktif di Kelas"]
    E --> F["🏆 Layar Leaderboard Akhir"]
    F --> G["📈 Analisis Sesi & Intelijen Longitudinal"]
```

### 1. Progressive Discovery pada Kategori Soal
- Tombol kategori jenjang **🎒 SD (1-6)**, **📘 SMP (7-9)**, dan **🎓 SMA (10-12)** serta pill kelas spesifik **hanya muncul jika ada $\ge 1$ bank soal** di database lokal. Hal ini mencegah guru mengklik filter yang kosong (*zero result dead-ends*).

### 2. 1-Click Session Templates
- Guru dapat menyimpan konfigurasi lengkap (Bank Soal + Aturan Waktu + Jumlah Tim + Mode) menjadi satu **Template Siap Pakai**.
- Saat masuk kelas, guru cukup menekan tombol `⚡ Mulai Cepat` untuk langsung bermain dalam 1 detik.

### 3. Longitudinal Classroom Intelligence 3.0
- **Trend Akurasi**: Melacak apakah grafik pemahaman kelas naik atau turun antar sesi pertemuan.
- **Diagnosis Topik Lemah**: Mendeteksi secara otomatis materi mana yang paling sering gagal dijawab siswa.
- **Teacher Action Hub**: Memberikan tombol `⚡ Luncurkan Drill Topik` untuk membuat sesi remedial khusus 5 soal secara instan.

---

## 7. Sensory Feedback (Suara, Animasi, & Keyboard UX)

### A. Web Audio Synthesizer (`sound.ts`)
Aplikasi tidak bergantung pada file audio eksternal `.mp3` besar, melainkan menggunakan **Web Audio API Oscillator**:
- **Tile Flip Sound**: Sine wave frekuensi 400Hz $\to$ 800Hz (100ms).
- **Correct Chime**: Akor mayor Arpeggio C5 $\to$ E5 $\to$ G5 $\to$ C6.
- **Wrong Buzzer**: Low square wave 180Hz $\to$ 110Hz.
- **Mystery Box Open**: Fanfare naik nada bertingkat.
- Tombol *Mute/Unmute* global tersedia di seluruh layar permainan.

### B. Micro-Interactions & Konfeti (`confetti.ts`)
- Partikel warna-warni kanvas berhamburan saat jawaban benar atau saat pengumuman juara podium di akhir sesi.

### C. Pintasan Keyboard Lengkap (Teacher Shortcuts)
Guru dapat mengoperasikan seluruh kuis tanpa menyentuh mouse:
- `1` / `2` / `3` / `4` atau `A` / `B` / `C` / `D`: Memilih opsi jawaban.
- `Space`: Membuka kunci jawaban / menghentikan jeda timer.
- `Enter`: Konfirmasi jawaban benar / lanjut ke ronde berikutnya.
- `Backspace` / `2`: Menandai jawaban salah.
- `Esc`: Menutup modal review.

---

## 8. Panduan Replikasi untuk Project Baru

Jika Anda ingin mengadopsi sistem UI/UX ini pada project baru (React, Next.js, Vue, Svelte, atau Flutter), ikuti langkah-langkah berikut:

### Langkah 1: Pasang Font Google
Tambahkan link font di `index.html` atau `@import` CSS:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800;900&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```

### Langkah 2: Konfigurasi Tailwind CSS
Salin konfigurasi warna, bayangan `boxShadow`, dan `borderRadius` dari [Bagian 2](#2-design-tokens--pondasi-visual) ke dalam `tailwind.config.js` Anda.

### Langkah 3: Buat 3 Komponen Fondasi
1. **Button**: Terapkan class `border-2 border-navy shadow-tactile active:translate-y-1 active:shadow-tactile-pressed`.
2. **Card**: Terapkan class `bg-surface rounded-tactile border-2 border-navy shadow-tactile-sm`.
3. **Modal**: Selalu gunakan `createPortal` ke `document.body` dengan `z-[9999]`.

### Langkah 4: Terapkan Prinsip "No-Dead-End" & Empty State
Pastikan setiap filter atau tampilan kosong selalu memiliki:
- Ilustrasi/Ikon representatif.
- Kalimat instruksi yang ramah dan solutif.
- Tombol aksi primer (CTA) yang jelas (*misal: "Mulai Kuis Pertama", "Reset Filter"*).

---

*MariMain / QuizBrawl Visual & Interaction System Architecture — Reference Edition 2026.*
