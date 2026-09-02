# UI/UX REDESIGN BRIEF — LOLOSCAT
> **Single Source of Truth for Future Redesign**  
> **Target Platform:** Web Desktop, Tablet, and Mobile Responsive  
> **Persona Target:** Peserta Seleksi CPNS & PPPK (Formasi Arsiparis Ahli Pertama & SKD Umum)

---

## 1. CURRENT PROBLEMS IDENTIFIED
1. **Card-Soup / Container Overload:** Dashboard dan beberapa halaman memuat terlalu banyak card bersarang (*card inside card inside card*), memicu *visual noise* dan kepadatan vertikal yang melelahkan mata saat belajar berjam-jam.
2. **Badge & Pill Density Tinggi:** Deretan badge teks berukuran 9–10px dengan border warna-warni memberi kesan template generic SaaS / AI-generated UI.
3. **Mobile Filter Inefficiency:** Halaman Mistake Bank di mobile menghabiskan hingga 40% paruh atas layar hanya untuk 4 dropdown filter statis.
4. **Information Hierarchy Clutter:** Duel Arena (gamifikasi) terlalu menonjol di sidebar utama dibanding silabus latihan inti.
5. **Kurangnya Keyboard Shortcut di Flashcards:** Pengguna desktop belum dapat menggunakan `Spacebar` (flip) dan `1-4` (rating) pada sesi hafalan cepat.

---

## 2. PRODUCT UX GOALS
- **Instant Readiness Clarity:** Dalam 3 detik, pengguna langsung mengetahui jarak nilainya terhadap Passing Grade resmi BKN (TWK 65, TIU 80, TKP 166).
- **Frictionless Remedial Loop:** Dari kesalahan ujian, pengguna dapat masuk ke mode bedah soal salah hanya dengan 1-klik.
- **Sterile Exam Realism:** Sesi simulasi CAT memberikan atmosfer ujian negara yang serius, bebas distraksi, dan presisi tinggi (54s per soal).
- **High Ergonomic Comfort:** Nyaman dipakai untuk sesi belajar intensif 2 hingga 4 jam berturut-turut tanpa mata lelah (*eye-strain free*).

---

## 3. DESIGN DIRECTION: "ACADEMIC PRECISION"
- **Mood & Personality:** Serius, Bersih, Presisi, Berwibawa, Akademis, dan Tepercaya.
- **Layout Philosophy:** *Whitespace-driven structure* — Mengganti kotak border card bersarang dengan pemisah tipis (*hairline divider*) dan spasi napas yang lega.
- **Typography:**
  - Headings: `IBM Plex Sans` (Semibold/Bold, tracking tight).
  - Body Text: `DM Sans` (Readable, line-height 1.6).
  - Data & Math: `JetBrains Mono` & native `KaTeX`.
- **Color Discipline:**
  - **Light Theme:** Soft Paper White (`#F8F9FA`), Slate Deep Charcoal (`#0F172A`), Hairline Border (`#E5E7EB`).
  - **Dark Theme:** Study Charcoal (`#0F1115` - bukan pure black AMOLED), Soft Text (`#F2F4F7`), Subdued Border (`#2A3038`).
  - **Single Accent:** Academic Teal (`#0D9488` Light / `#5DD6C0` Dark).
  - **Functional Status Only:** Hijau (Lolos PG), Amber (Ragu/Tempo), Merah (Salah/Gagal).

---

## 4. INFORMATION ARCHITECTURE (IA) RECOMMENDATION
1. **Sidebar Navigation (Prioritas Ulang):**
   - **Grup 1: BELAJAR & PERSIAPAN**
     - Dashboard (`/`)
     - Modul Latihan Silabus (`/latihan`)
     - Mistake Bank (`/mistake-bank`)
     - Flashcards SKB (`/flashcards`)
   - **Grup 2: SIMULASI & EVALUASI**
     - Simulasi CAT BKN (`/simulasi-cat`)
     - Riwayat & Evaluasi Nilai (`/riwayat-ujian`)
     - Leaderboard Nasional (`/leaderboard`)
   - **Grup 3: FITUR EKSTRA & AI**
     - AI Tutor Bedah Soal (`/ai-tutor`)
     - Duel Arena 1v1 (`/duel`)
     - Bank Soal & Paket (`/bank-soal`)
   - **Grup 4: PENGATURAN**
     - Pengaturan & Cloud (`/settings`)
     - Digitasi Soal / Admin (`/import` & `/stitcher`)

---

## 5. DESIGN PRINCIPLES
1. **Data Authenticity Over Decoration:** Jangan pernah menggunakan grafik atau elemen animasi yang tidak memiliki data fungsional nyata.
2. **One Primary Action Per View:** Setiap halaman harus memiliki 1 Primary CTA yang tidak bersaing dengan 5 tombol lain.
3. **No Technical Jargon in Public UI:** Hindari menampilkan istilah teknis internal seperti "Deterministic Ranking", "PostgreSQL Connected", atau "Jaccard Metric".
4. **Desktop & Mobile Parity:** Semua fitur inti (ujian, debrief, drill salah, flashcards) harus sama nyamannya di layar laptop maupun smartphone.

---

## 6. KEEP / REMOVE / REWORK MATRIX

| Elemen | Status | Instruksi Tindakan |
|---|---|---|
| **Circular Score Readiness Gauge** | **KEEP** | Pertahankan kalkulasi berbasis data riil simulasi CAT. |
| **Mesin Simulasi CAT & Keyboard Shortcuts** | **KEEP** | Pertahankan tata letak soal, timer BKN, dan palette 110 nomor. |
| **Post-Exam Debrief Modal** | **KEEP** | Pertahankan komparasi delta skor $\Delta$ dan 1-klik remedial Mistake Bank. |
| **Google Profile 1-Click Chooser** | **KEEP** | Pertahankan untuk kemudahan login dan pengujian. |
| **Dashboard Card Layout (Card Soup)** | **REWORK** | Bersihkan nesting border berlebih; gunakan whitespace dan typography contrast. |
| **Adaptive Study Plan 7-Day Checklist** | **REWORK** | Ringkas tampilan menjadi format horizontal calendar-strip / compact list. |
| **Mobile Mistake Bank Filter** | **REWORK** | Ubah 4 baris dropdown statis menjadi tombol modal filter bottom-sheet. |
| **Badge Density Berlebihan** | **REMOVE** | Hapus badge bertumpuk; integrasikan metadata ke dalam satu baris teks bersih. |
| **Teks Teknis Database di Sidebar Footer** | **REWORK** | Ganti dengan status cloud sederhana: *"Tersinkron"* atau *"Mode Offline"*. |

---

## 7. REDESIGN PRIORITY (P0 — P3)

### P0 — Critical (Immediate UX Impact)
- **Dashboard Decluttering:** Mengurangi jumlah card borders dan menyederhanakan jadwal 7-hari agar tidak memakan seluruh viewport.
- **Mobile Filter Drawer pada Mistake Bank:** Membebaskan ruang vertikal pada layar smartphone.

### P1 — High Impact
- **Keyboard Shortcuts di Flashcard Study:** Tambahkan navigasi `Spacebar` (Flip) dan `1-4` (Rating kartu).
- **Pembersihan Badge & Diferensiasi Ikon:** Standarisasi ikon semantik di seluruh sistem.

### P2 — Polish
- **Simplifikasi Status Cloud di Sidebar Footer:** Bahasa yang ramah untuk pengguna non-teknis.
- **Header Global Unification:** Hilangkan duplikasi judul halaman antara topbar dan body content.

### P3 — Nice to Have
- **Image Stitcher UI Polish:** Perapihan kontrol slider canvas untuk administrator.

---

## 8. CAT SIMULATION DESIGN PRINCIPLES
- **Urgensi Terukur:** Timer ditampilkan dengan font monospace besar, berubah warna menjadi amber pada 5 menit terakhir dan merah berkedip pada 1 menit terakhir.
- **Zero Input Delay:** Pemilihan opsi jawaban via mouse atau keyboard shortcut (`A-E`) harus memberikan respon instan tanpa animasi jeda (*instant state feedback*).
- **Anti Double-Submit Guard:** Tombol "Selesaikan Ujian" wajib dilindungi network lock untuk mencegah pengiriman ganda.
- **Clear Status Palette:**
  - Hijau = Terjawab
  - Putih/Abu = Belum Dijawab
  - Kuning = Ragu-ragu
  - Ungu Bintang = Ditandai Sulit

---

## 9. MOBILE UX PRINCIPLES
- **Thumb-Zone Optimization:** Tombol aksi kritis (Sebelumnya, Selanjutnya, Ragu, Selesai) harus mudah dijangkau oleh jempol pada paruh bawah layar.
- **Bottom-Sheet Pattern:** Gunakan bottom sheet untuk navigasi nomor soal dan filter complex daripada modal melayang yang memotong layar.
- **Tappable Minimum:** Seluruh elemen interaktif memiliki touch target minimum $44 \times 44\text{px}$.

---

## 10. ACCESSIBILITY (A11Y) PRINCIPLES
- Kontras rasio teks minimal 4.5:1 (WCAG AA) untuk teks normal dan 3:1 untuk teks besar.
- Semua elemen interaktif wajib memiliki `focus-visible` ring yang kontras.
- Tidak bergantung pada warna semata untuk menyampaikan informasi (wajib disertai teks label/ikon).

---

## 11. THINGS THE REDESIGN MUST NOT DO (NON-NEGOTIABLES)
- ❌ **JANGAN merusak CAT Engine, rumus scoring resmi BKN, atau format subtes TWK/TIU/TKP.**
- ❌ **JANGAN menambahkan animasi lambat / transisi berat pada saat sesi ujian berlangsung.**
- ❌ **JANGAN menyembunyikan timer atau nomor navigasi soal dari jangkauan pandang peserta.**
- ❌ **JANGAN mengubah format data di LocalStorage atau database InsForge tanpa backward compatibility.**
- ❌ **JANGAN membuat tampilan menjadi 'kartun/gamified' secara berlebihan pada modul ujian formal.**
- ❌ **JANGAN mengekspos kunci jawaban atau pembahasan sebelum sesi ujian resmi diselesaikan.**

---
*Dokumen ini merupakan ringkasan keputusan desain resmi untuk memandu tahap visual redesign LolosCAT.*
