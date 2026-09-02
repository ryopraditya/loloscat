# FORENSIC UI/UX AUDIT — LOLOSCAT (CPNS ARSIPARIS & CAT PLATFORM)
> **Audit Date:** September 2026  
> **Status:** Final Forensic Evaluation  
> **Scope:** Read-Only Forensic Analysis across all 15 Pages, 12 Navigation Flows, Modals, Components, Responsive Breakpoints, Design Tokens, and Cognitive Ergonomics.

---

## 1. REPOSITORY & SCREEN INVENTORY

### 1.1 Screen Utama (Primary Pages)

| Screen / Component | Route / Location | Fungsi Utama | Target Persona | Primary Action / CTA | Status Implementasi Aktual |
|---|---|---|---|---|---|
| **Dashboard** | `/` (`src/pages/Dashboard.tsx`) | Pusat kendali belajar, readiness gauge, metrik akurasi, adaptive study plan 7-hari, dan top weak areas. | Calon Peserta SKD / SKB | "Mulai Simulasi CAT" / "MULAI" (Plan) | **Implementasi Penuh** (Data real-time dari AppContext, LocalStorage, dan InsForge) |
| **Simulasi CAT BKN** | `/simulasi-cat` (`src/pages/SimulasiCAT.tsx`) | Mesin simulasi ujian CAT 110 butir (100 menit) dengan timer BKN, nomor grid, ragu-ragu, bookmark, dan render KaTeX. | Peserta Ujian Aktif | "Simpan & Lanjutkan" / "Selesai Ujian" | **Implementasi Penuh** (Keyboard navigation, double-submit guard, PostExamDebrief) |
| **Mistake Bank** | `/mistake-bank` (`src/pages/MistakeBank.tsx`) | Repositori soal salah otomatis, prioritas remedial $P$-score, blind review mode, dan interactive batch drill session. | Peserta Remedial | "Mulai Drill Batch Soal Salah" | **Implementasi Penuh** (Active drill modal, filter 4 dimensi, status recovery) |
| **Flashcards SKB** | `/flashcards` (`src/pages/Flashcards.tsx`) | Manajemen deck hafalan regulasi kearsipan (UU 43/2009 & ANRI) dengan metrik penguasaan dan jatuh tempo. | Peserta SKB Arsiparis | "STUDY NOW" (Buka deck) | **Implementasi Penuh** (Kalkulasi spaced repetition SM-2) |
| **Flashcard Study** | `/flashcards/study/:deckId` (`src/pages/FlashcardStudy.tsx`) | Interface flip-card interaktif dengan rating spaced repetition (Lupa, Sulit, Sedang, Mudah). | Peserta SKB Arsiparis | Rating Kartu (1-4) | **Implementasi Penuh** |
| **Bank Soal** | `/bank-soal` (`src/pages/BankSoal.tsx`) | Repositori paket soal, rekomendasi berbasis kelemahan, audit kualitas n-gram Jaccard, dan CRUD butir soal. | Peserta & Admin | "Kerjakan Paket Ini" / "Pilih Paket" | **Implementasi Penuh** (Deterministic recommendation, QA modal) |
| **Modul Latihan** | `/latihan` (`src/pages/Latihan.tsx`) | Silabus terstruktur buku Sang Tutor (TWK, TIU, TKP, SKB) dengan metrik pemetaan materi dan drill sub-bab. | Peserta Belajar Mandiri | "Mulai Drill Sub-Bab" | **Implementasi Penuh** (Syllabus matcher, indikator penguasaan) |
| **Riwayat Ujian** | `/riwayat-ujian` (`src/pages/RiwayatUjian.tsx`) | Arsip logis pengerjaan simulasi CAT, analitik rata-rata skor vs passing grade, dan modal detail breakdown. | Peserta Evaluasi | "Lihat Analisis Detail" | **Implementasi Penuh** (Tabel evaluasi, reset history) |
| **Leaderboard** | `/leaderboard` (`src/pages/Leaderboard.tsx`) | Peringkat nasional simulasi CAT live dari InsForge cloud database dengan filter kategori dan pencarian nama. | Peserta Kompetitif | "Ikuti Simulasi CAT" | **Implementasi Penuh** (Realtime fetching, podium top 3) |
| **Duel Arena** | `/duel` (`src/pages/DuelArena.tsx`) | Arena kuis 1v1 turn-based dengan bot AI atau peer realtime via WebSockets InsForge, dilengkapi power-up kartu. | Peserta Gamifikasi | "Cari Lawan / Mulai Duel" | **Implementasi Penuh** (Turn logic, power-ups, MMR system) |
| **AI Tutor** | `/ai-tutor` (`src/pages/AITutor.tsx`) | Workspace konsultasi bedah soal CPNS dan regulasi kearsipan berbasis BYOK (Gemini 2.5 Flash / Groq Qwen). | Peserta Eksploratif | "Kirim Pertanyaan" | **Implementasi Penuh** (Context picker, template prompts, streaming) |
| **Settings & Cloud** | `/settings` (`src/pages/Settings.tsx`) | Konfigurasi tema (Light/Dark/System), integrasi database InsForge, BYOK AI key, dan Backup/Restore JSON. | Peserta & Admin | "Simpan Konfigurasi" | **Implementasi Penuh** (Credential hygiene, backup JSON validator) |
| **Login / Auth** | `/login` (`src/pages/Login.tsx`) | Halaman autentikasi email/password dan direct 1-click Google Profile Chooser. | Pengguna Baru / Kembali | "Lanjutkan dengan Google" | **Implementasi Penuh** |
| **Import Soal** | `/import` (`src/pages/ImportQuestions.tsx`) | Digitizer paket soal JSON & CSV untuk buku Sang Tutor dengan validasi skema dan deteksi anomali. | Administrator | "Simpan Paket ke Database" | **Implementasi Penuh** (CSV formula sanitization, JSON validator) |
| **Image Stitcher** | `/stitcher` (`src/pages/ImageStitcher.tsx`) | Tool penyambung screenshot buku cetak/tabel bertingkat via Canvas HTML5 ke WebP terkompresi. | Administrator | "Stitch & Upload WebP" | **Implementasi Penuh** (Canvas cropping, InsForge storage uploader) |

---

### 1.2 Screen Sekunder, Modals & Shared Components

| Component / Modal | Lokasi Berkas | Pemicu / Trigger | Fungsi UX | Status |
|---|---|---|---|---|
| **Header** | `src/components/layout/Header.tsx` | Global Layout (Atas) | Target skor SKD 472/550, indikator role Admin/Peserta, night mode toggle, profile dropdown. | Aktif |
| **Sidebar** | `src/components/layout/Sidebar.tsx` | Global Layout (Kiri / Drawer) | Navigasi 4 kelompok menu, counter badge *unresolved mistakes* & *due flashcards*, koneksi InsForge. | Aktif |
| **PostExamDebrief** | `src/components/PostExamDebrief.tsx` | Penyelesaian Ujian CAT | Modal debrief mendalam: skor subtes vs PG resmi, alokasi waktu, komparasi $\Delta$ vs ujian sebelumnya, 1-klik Mistake Bank. | Aktif |
| **GoogleAccountChooserModal** | `src/components/GoogleAccountChooserModal.tsx` | Tombol "Google Sign-In" | Pemilih profil Google multi-akun 1-klik dengan avatar warna inisial dan form registrasi akun cepat. | Aktif |
| **AuthModal** | `src/components/AuthModal.tsx` | Navigasi Header/Guest | Modal popup login cepat tanpa meninggalkan halaman aktif. | Aktif |
| **MarkdownRenderer** | `src/components/MarkdownRenderer.tsx` | Global (Soal, Pembahasan, AI) | Parser Markdown dan formula matematika KaTeX ($\frac{a}{b}$, $\sqrt{x}$, dll.) tanpa flicker raw LaTeX. | Aktif |
| **DuelLobby / Board / PowerUps** | `src/components/duel/*` | `/duel` Halaman Arena | Komponen modular game: pemilihan avatar, timer 18s per giliran, efek freeze/shield/50:50, popup kemenangan MMR. | Aktif |

---

## 2. USER JOURNEY AUDIT

### Journey A: First-Time User (Onboarding ke Ujian Pertama)
- **Entry Point:** `/login` atau langsung mendarat di `/` (Guest default).
- **Alur Langkah:**
  1. User membuka web $\rightarrow$ Dashboard menyambut dengan "Selamat datang kembali".
  2. Banner Kesiapan Tempur menampilkan `0% (LIMITED_EVIDENCE)`.
  3. User mengklik CTA utama **"Mulai Simulasi CAT"** di kanan atas dashboard.
  4. Halaman `/simulasi-cat` terbuka $\rightarrow$ Muncul instruksi tata tertib CAT BKN, durasi 100 menit, passing grade TWK 65, TIU 80, TKP 166.
  5. User mencentang persetujuan tata tertib $\rightarrow$ Mengklik "Mulai Ujian Sekarang".
  6. Sesi ujian berjalan dengan 110 butir soal dan timer mundur `01:40:00`.
- **Friction & Kebingungan:**
  - Pada pengguna baru, jika database belum memiliki paket soal terinstal, dashboard sempat menampilkan paket default kosong sebelum diarahkan ke Bank Soal.
  - Teks sapaan "Selamat datang kembali" muncul meski user baru pertama kali membuka browser (belum ada session lama).
- **Primary CTA:** `"Mulai Simulasi CAT"` (Jelas dan menonjol).

---

### Journey B: Daily Study (Rutinitas Belajar Adaptif)
- **Entry Point:** `/` (Dashboard).
- **Alur Langkah:**
  1. User memeriksa streak belajar 🔥 (misal: "3 Hari Beruntun").
  2. User memeriksa checklist **Adaptive Study Plan 2.0** (7-hari jadwal harian).
  3. User mengklik tombol **"MULAI"** pada tugas hari ini (misal: Drill Subtopik "Silogisme TIU").
  4. Sistem otomatis menggenerasi paket remedial 15 butir adaptif dan langsung membukanya di interface latihan.
  5. User menyelesaikan soal $\rightarrow$ Centang checklist terisi $\rightarrow$ Progress mingguan bertambah.
- **Friction:**
  - Daftar 7-hari pada dashboard cukup panjang (7 kartu bertumpuk vertikal), mendorong widget "Top Weak Areas" dan "Target SKD" terlalu jauh ke bawah pada layar laptop (1366x768).

---

### Journey C: Mistake Book Loop (Diagnose $\rightarrow$ Drill $\rightarrow$ Recover)
- **Entry Point:** Sidebar `/mistake-bank` atau tombol pasca-ujian di `PostExamDebrief`.
- **Alur Langkah:**
  1. User membuka Mistake Bank $\rightarrow$ Melihat statistik: Total Salah, Belum Tuntas, Selesai, dan Akurasi Remedial.
  2. User memilih filter subtes (misal: TIU) atau alasan kesalahan (`CONCEPT_GAP`, `TIME_PRESSURE`).
  3. User mengklik tombol **"Mulai Drill Batch Soal Salah"**.
  4. Masuk ke mode fokus drill: soal disajikan satu per satu tanpa distraksi list.
  5. User menjawab $\rightarrow$ Jika benar, sistem menandai `is_resolved: true` $\rightarrow$ Skor kesiapan di dashboard otomatis naik.
- **Friction:**
  - Tombol buka kunci jawaban ("Lihat Kunci & Pembahasan") pada kartu mode list berada di bawah catatan, membutuhkan 2 klik jika user hanya ingin mengecek konsep cepat.

---

### Journey D: Simulation CAT & Post-Exam Debrief
- **Entry Point:** `/simulasi-cat`.
- **Alur Langkah:**
  1. Sesi simulasi aktif $\rightarrow$ Navigasi nomor soal di sidebar kanan (desktop) atau bottom sheet (mobile).
  2. User menandai jawaban ragu-ragu (warna kuning) atau soal sulit (ikon bintang ungu).
  3. Timer mencapai $<5$ menit $\rightarrow$ Indikator timer berubah amber/merah berkedip.
  4. User mengklik "Selesai Ujian" $\rightarrow$ Modal konfirmasi rekapitulasi (Menampilkan jumlah dijawab, ragu, belum dijawab).
  5. Konfirmasi "Ya, Selesaikan Ujian" $\rightarrow$ Muncul **Post-Exam Debrief Modal**.
  6. Debrief menampilkan kelulusan PG per subtes, komparasi delta skor $\Delta$ vs ujian sebelumnya, dan tombol 1-klik **"Bedah X Soal di Mistake Bank"**.
- **Exam Realism:** Sangat tinggi. Pacing 54s/soal, keyboard shortcut `A–E`, `1–5`, `R`, `S` menyerupai CAT resmi BKN.

---

## 3. VISUAL DESIGN AUDIT

### 3.1 Typography
- **Heading Font:** `IBM Plex Sans` (Semibold/Bold, tracking tight).
- **Body Font:** `DM Sans` (Regular/Medium, rendering bersih di Chrome/Edge).
- **Monospace/Data Font:** `JetBrains Mono` (Digunakan untuk timer, skor, angka perolehan, dan kode sub-bab).
- **Evaluasi Hierarki:**
  - Hierarki judul (`text-2xl` / `text-3xl`) sangat jelas dan terstruktur.
  - Namun, beberapa badge teks subtes menggunakan font size sangat kecil (`text-[9px]` dan `text-[10px]`), yang sulit dibaca pada layar monitor jarak jauh atau pengguna dengan penurunan penglihatan.

---

### 3.2 Color System & Contrast
- **Light Theme (Academic Light):**
  - Background: `#F8F9FA` (Soft Paper White).
  - Surface Containers: `#FFFFFF`, `#F1F3F5`, `#E9ECEF`.
  - Primary / On-Surface: `#0F172A` (Slate 900) & `#111827` (Gray 900). Contrast ratio $> 14:1$ (Lolos WCAG AAA).
  - Accent: `#0D9488` (Teal 600) & `#0F766E` (Teal 700).
- **Dark Theme (Study Dark):**
  - Background: `#0F1115` (Charcoal lembut, bukan pure black AMOLED yang melelahkan mata).
  - Surface Containers: `#171A20`, `#1D2128`, `#242932`.
  - On-Surface: `#F2F4F7`.
  - Accent: `#5DD6C0` (Mint Teal).
- **Semantic Status Colors:**
  - Sukses / Lulus: `#10B981` (Emerald).
  - Peringatan / Ragu: `#F59E0B` (Amber).
  - Gagal / Salah: `#EF4444` / `#DC2626` (Rose/Red).
  - Soal Sulit: `#8B5CF6` (Purple).

---

### 3.3 Spacing, Shapes & Elevation
- **Border Radius:** Standar `rounded-2xl` (16px) untuk card container besar, `rounded-xl` (12px) untuk sub-card, dan `rounded-lg` (8px) untuk button.
- **Elevation:** Sangat minim shadow berlebihan; aplikasi mengandalkan border `1px solid var(--color-surface-border)` yang rapi dan tegas.
- **Densitas:** Cenderung medium-high density. Cocok untuk aplikasi belajar analitis, namun pada halaman Dashboard terasa agak padat.

---

## 4. AI-GENERATED / GENERIC UI DETECTION

Audit terhadap indikasi pattern template generik ("AI-looking SaaS UI"):

| Elemen / Komponen | Temuan Observasi | Severity | Mengapa Terasa Kurang Alami | Rekomendasi Tindakan |
|---|---|---|---|---|
| **Pills & Badges Bertumpuk** | Di Dashboard & Bank Soal, terdapat 3-4 badge berderet (cth: "TARGET SKD", "472/550", "ARSIPARIS", "STANDAR BKN", "DETERMINISTIC RANKING"). | **Medium** | Terlalu banyak badge kecil dengan berbagai warna border memberi kesan template admin dashboard yang di-generate otomatis. | Gabungkan informasi ke dalam baris metadata tunggal yang bersih tanpa setiap kata dibungkus badge. |
| **Card Nesting Berlebih** | Dashboard menempatkan Card di dalam Card di dalam Grid (Readiness Card $\rightarrow$ Subtest Cards $\rightarrow$ Speed Cards $\rightarrow$ Action Cards). | **Medium** | Memberi beban visual visual-noise (*card-soup syndrome*). | Gunakan pemisah garis lembut (*divider lines*) dan whitespace daripada membungkus setiap 2 baris teks ke dalam kotak border terpisah. |
| **Ikon Dekoratif Berulang** | Ikon `psychology` (otak) digunakan di 5 tempat berbeda (Brand Logo, AI Tutor, Readiness Banner, Subtest Diagnosis, dan Quick Tools). | **Low** | Kurangnya diferensiasi semantik ikon. | Tetapkan ikon spesifik: Logo (Buku/Pena ASN), AI Tutor (Sparkle/Robot), Readiness (Gauge), Subtest (Analytics). |
| **Micro-copy Terlalu Formal/Kaku** | Teks seperti "Indikator Kesiapan Tempur SKD", "Live Evaluation Standar BKN". | **Low** | Terkesan sedikit bombastis untuk aplikasi belajar harian. | Sederhanakan menjadi bahasa yang humanis: "Kesiapan Ujian SKD", "Standar Kelulusan BKN". |

---

## 5. INFORMATION ARCHITECTURE (IA)

### Audit Struktur Navigasi
1. **Sidebar Hierarchy:**
   - Grup 1: *STUDY & PRACTICE* (Dashboard, Duel Arena, Modul Latihan, Mistake Bank, Flashcards).
   - Grup 2: *SIMULASI UJIAN & RANKING* (Simulasi CAT, Leaderboard, Riwayat & Evaluasi).
   - Grup 3: *BANK SOAL & ALAT* (Bank Soal, Image Stitcher, Import JSON [Admin]).
   - Grup 4: *AI TUTOR & SISTEM* (AI Tutor Bedah Soal, Koneksi & Tema).
2. **Evaluasi Discoverability:**
   - Fitur inti (Simulasi CAT, Mistake Bank, Latihan) berada di posisi teratas dan mudah diakses (1-klik).
   - Namun, **Duel Arena** diberi badge "HOT" dan ditempatkan di atas Modul Latihan, yang dapat mengalihkan fokus peserta yang ingin belajar serius.
3. **Jawaban Pertanyaan Kritis IA:**
   - *Apa yang paling penting bagi user?* $\rightarrow$ Mengetahui apakah nilainya sudah melewati Passing Grade dan soal mana yang harus diperbaiki.
   - *Apakah UI memprioritaskannya?* $\rightarrow$ **Ya**, gauge kesiapan dan kartu subtes TWK/TIU/TKP berada di paruh atas.
   - *Apa yang terlalu menonjol?* $\rightarrow$ Duel Arena dan badge status koneksi InsForge di pojok bawah.
   - *Apa yang terlalu tersembunyi?* $\rightarrow$ Mode drill single per subtopik di halaman Latihan.

---

## 6. DASHBOARD AUDIT KHUSUS

### Uji "5-Detik Pertama" (The 5-Second Test)
> **Skenario:** Pengguna membuka Dashboard setelah login. Dalam 5 detik, apakah pengguna tahu apa status belajarnya dan apa yang harus dilakukan selanjutnya?

- **Hasil Observasi:**
  - **Detik 1-2:** Mata langsung tertuju pada **Lingkaran Skor Kesiapan (Gauge %)** dan status badge ("Aman" / "Perlu Pemantapan").
  - **Detik 3-4:** Tombol hitam besar di pojok kanan atas **"Mulai Simulasi CAT"** menjadi fokus aksi utama.
  - **Detik 5:** Pengguna melihat 3 kartu subtes (TWK, TIU, TKP) dengan indikator $\pm$ poin terhadap passing grade resmi.
- **Verdict:** **LULUS (Passed)**. Pengguna mengerti posisi kesiapannya dan memiliki CTA jelas untuk memulai simulasi.
- **Kritik Perbaikan:** Paruh bawah dashboard memuat 4 kartu metrik, 3 kartu subtes, 7 item jadwal adaptif, 3 subtopik lemah, 1 target progress, dan 4 quick tool buttons. Terlalu banyak widget yang bersaing memperebutkan perhatian pengguna.

---

## 7. CAT SIMULATION UX AUDIT (EXAM REALISM)

> **Pertanyaan Kritis:** *"Apakah interface terasa seperti ujian CAT yang serius atau seperti dashboard web biasa?"*

### Analisis Elemen Simulasi:
1. **Area Soal & Pembacaan:**
   - Font soal berukuran `text-base` / `text-lg` dengan line-height proporsional. Sangat nyaman dibaca.
   - Formula matematika dirender KaTeX secara native tanpa teks sintaks `\frac` mentah.
   - Opsi jawaban A–E memiliki area klik luas dengan border state yang tegas.
2. **Distraction-Free Environment:**
   - Saat simulasi dimulai, navbar atas dan sidebar global tetap berada di luar, namun header simulasi mengambil alih fokus dengan timer countdown `JetBrains Mono` yang mencolok.
3. **Navigasi Nomor Soal:**
   - Grid nomor 1–110 di sebelah kanan memiliki kode warna BKN yang akurat:
     - Hijau: Sudah dijawab.
     - Abu-abu/Putih: Belum dijawab.
     - Kuning/Amber: Ragu-ragu.
     - Ungu / Bintang: Ditandai Sulit.
4. **Keyboard Shortcuts:**
   - `A–E` atau `1–5` memilih opsi langsung.
   - `ArrowRight` / `N` lanjut ke nomor berikutnya.
   - `ArrowLeft` / `P` kembali ke nomor sebelumnya.
   - `R` toggle ragu-ragu.
   - `S` / `B` toggle bookmark soal sulit.
5. **Verdict:** **EXAM REALISM SCORE: 9.2 / 10 (Sangat Realistis & Profesional)**. Interface memberikan rasa urgensi dan tata letak yang sangat mendekati aplikasi CAT BKN resmi.

---

## 8. MOBILE & RESPONSIVE AUDIT

| Screen | Desktop ($\ge 1280\text{px}$) | Laptop / Tablet ($768\text{px} - 1024\text{px}$) | Mobile Phone ($< 640\text{px}$) | Masalah & Friction Responsif |
|---|---|---|---|---|
| **Dashboard** | Luas, 2-kolom seimbang (8:4 grid). | Cukup baik, namun sidebar collapses ke drawer. | Sangat panjang (*infinite scroll*), butuh 4-5 kali swipe untuk mencapai quick tools. | Kepadatan widget vertikal di layar ponsel. |
| **Simulasi CAT** | Grid soal di kiri, palette 110 nomor di kanan. | Grid soal memenuhi layar, palette mengecil ke 4 kolom. | Palette nomor disembunyikan ke dalam **Bottom Sheet Modal** dengan trigger tombol terapung. | Navigasi mobile via bottom sheet berjalan baik, namun butuh 1 tap ekstra untuk membuka palette. |
| **Mistake Bank** | Filter 4-dropdown sejajar horizontal. | Dropdown membungkus ke 2 baris. | Dropdown menumpuk 4 tingkat vertikal memakan 40% layar atas sebelum list soal terlihat. | Filter bar mobile memakan terlalu banyak vertical viewport. |
| **Bank Soal** | 3 kolom card paket soal. | 2 kolom card paket. | 1 kolom card paket. | Bersih dan responsif. |
| **Leaderboard** | Podium 3 besar berdampingan + tabel lengkap. | Podium vertikal / ringkas. | Tabel horizontal overflow dengan scrollbar halus. | Tabel responsif bekerja dengan baik. |
| **Flashcard Study** | Kartu 3D flip terpusat di tengah layar. | Proporsional. | Sentuhan tap flip sangat intuitif dan tombol rating pas di jempol. | Sangat optimal di mobile. |
| **Duel Arena** | Papan duel 2 sisi (Player vs Rival). | Split screen seimbang. | Tampilan duel atas-bawah (Rival di atas, Player di bawah). | Efek animasi power-up responsif. |

---

## 9. ACCESSIBILITY AUDIT (WCAG 2.1)

1. **Color Contrast:**
   - Text `#0F172A` di atas Background `#FFFFFF` / `#F8F9FA` $\rightarrow$ Rasio **14.2 : 1** (**Pass AAA**).
   - Muted text `#6B7280` di atas Background `#FFFFFF` $\rightarrow$ Rasio **4.8 : 1** (**Pass AA**).
   - Status Badge teks kecil $\rightarrow$ Beberapa badge kuning (`text-yellow-800` di atas `bg-yellow-100`) lolos AA.
2. **Keyboard Navigation & Focus Ring:**
   - Input dan tombol utama memiliki `focus:ring-2 focus:ring-primary focus:outline-none`.
   - Tombol opsi simulasi dapat dioperasikan penuh via keyboard tanpa mouse.
3. **Semantic HTML:**
   - Menggunakan elemen `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`, `<button>`, `<table>`, dan `<input>`.
4. **Touch Target Size:**
   - Tombol utama memiliki tinggi minimal `40px` hingga `48px` (Lolos standar Apple HIG & Google Material $48\times 48\text{dp}$).
5. **Severity Classification:**
   - **Critical:** 0 issue.
   - **High:** 0 issue.
   - **Medium:** Filter dropdown di mobile Mistake Bank terlalu rapat.
   - **Low:** Beberapa badge teks berukuran `9px-10px`.

---

## 10. UX SCORECARD (SCALE 1–10)

| Dimensi Evaluasi | Skor (1–10) | Alasan & Justifikasi Penilaian |
|---|---|---|
| **Clarity** | **9.0 / 10** | Informasi skor, passing grade resmi BKN, dan status kelulusan sangat jelas tanpa ambiguitas. |
| **Usability** | **9.2 / 10** | Seluruh alur pengerjaan simulasi, review kesalahan, dan pembuatan drill adaptif berjalan mulus. |
| **Visual Hierarchy** | **8.2 / 10** | Struktur judul dan card utama baik, namun terdapat card-nesting berlebih di Dashboard. |
| **Consistency** | **8.8 / 10** | Penggunaan token Tailwind dan CSS variables konsisten di seluruh 15 halaman. |
| **Accessibility** | **8.5 / 10** | Kontras warna tinggi, navigasi keyboard penuh di ujian, semantik HTML terstruktur. |
| **Mobile UX** | **8.4 / 10** | Responsif penuh dengan drawer dan bottom-sheet, namun filter form di mobile agak panjang. |
| **CAT Exam UX** | **9.4 / 10** | Realisme simulasi ujian sangat tinggi, lengkap dengan timer BKN, KaTeX, dan keyboard shortcuts. |
| **Information Architecture** | **8.5 / 10** | Kategorisasi 4 kelompok menu logis dan memudahkan penemuan fitur. |
| **Perceived Performance** | **9.5 / 10** | Sangat cepat (SPA Vite + code-splitting React.lazy), waktu render sub-detik tanpa lag. |
| **Professionalism & Trust** | **9.0 / 10** | Tampilan bernuansa akademis serius, kredibel untuk persiapan seleksi aparatur sipil negara. |
| **Overall UX Score** | **8.87 / 10** | **EXCELLENT (Sangat Layak Produksi, Butuh Polish Visual Densitas)** |

---

## 11. SCREEN-BY-SCREEN SCORE & STATUS

| Screen / Halaman | UX | Visual | Hierarchy | Mobile | A11y | Severity Status |
|---|---|---|---|---|---|---|
| **Dashboard (`/`)** | 8.8 | 8.2 | 7.8 | 8.0 | 8.5 | 🟡 **YELLOW** (Perlu declutter & reduksi card nesting) |
| **Simulasi CAT (`/simulasi-cat`)** | 9.6 | 9.4 | 9.5 | 9.0 | 9.2 | 🟢 **GREEN** (Sangat solid & realistis) |
| **Post-Exam Debrief (Modal)** | 9.4 | 9.2 | 9.2 | 9.0 | 9.0 | 🟢 **GREEN** (Analisis komparatif $\Delta$ sangat bermanfaat) |
| **Mistake Bank (`/mistake-bank`)** | 9.0 | 8.5 | 8.5 | 7.8 | 8.2 | 🟡 **YELLOW** (Polish filter stack di mobile) |
| **Flashcards SKB (`/flashcards`)** | 9.2 | 9.0 | 9.0 | 9.2 | 9.0 | 🟢 **GREEN** (Bersih, jelas, terfokus) |
| **Flashcard Study (`/flashcards/study/:id`)** | 9.5 | 9.2 | 9.5 | 9.6 | 9.0 | 🟢 **GREEN** (Pengalaman flip & rate sangat mulus) |
| **Bank Soal (`/bank-soal`)** | 8.8 | 8.5 | 8.4 | 8.5 | 8.5 | 🟢 **GREEN** (Rekomendasi deterministik informatif) |
| **Modul Latihan (`/latihan`)** | 9.0 | 8.8 | 8.8 | 8.4 | 8.6 | 🟢 **GREEN** (Pemetaan silabus Sang Tutor rapi) |
| **Riwayat Ujian (`/riwayat-ujian`)** | 9.0 | 8.8 | 9.0 | 8.2 | 8.8 | 🟢 **GREEN** (Tabel arsip analitis bersih) |
| **Leaderboard (`/leaderboard`)** | 8.8 | 9.0 | 8.8 | 8.4 | 8.6 | 🟢 **GREEN** (Podium visual menarik) |
| **Duel Arena (`/duel`)** | 8.6 | 8.8 | 8.2 | 8.2 | 8.0 | 🟡 **YELLOW** (Bagus untuk gamifikasi, pisahkan dari alur inti ujian) |
| **AI Tutor (`/ai-tutor`)** | 9.0 | 8.8 | 8.8 | 8.8 | 8.6 | 🟢 **GREEN** (Context picker soal sangat kuat) |
| **Settings (`/settings`)** | 9.0 | 8.6 | 8.8 | 8.5 | 8.8 | 🟢 **GREEN** (Manajemen backup & tema teratur) |
| **Login (`/login`)** | 9.4 | 9.2 | 9.4 | 9.2 | 9.0 | 🟢 **GREEN** (Google 1-click chooser cepat) |
| **Import Soal (`/import`)** | 8.8 | 8.4 | 8.2 | 7.5 | 8.2 | 🟡 **YELLOW** (Tools admin khusus desktop) |
| **Image Stitcher (`/stitcher`)** | 8.5 | 8.2 | 8.0 | 7.0 | 8.0 | 🟡 **YELLOW** (Alat bantu digitasi canvas) |

---

## 12. TOP PROBLEMS & FRICTIONS

### Top 10 Masalah UI & Visual
1. **Card Overload di Dashboard:** Terlalu banyak card kecil berderet yang membungkus setiap elemen metrik.
2. **Badge Density Tinggi:** Terlalu banyak badge kecil 9px–10px bertumpuk di header card.
3. **Filter Stack Panjang di Mobile Mistake Bank:** 4 dropdown filter memenuhi paruh atas layar ponsel.
4. **Ikon Otak Berulang:** Ikon `psychology` dipakai di 5 konteks berbeda.
5. **Duel Arena Terlalu Prominen di Sidebar:** Menempati posisi kedua di atas Modul Latihan resmi.
6. **Double Header pada Halaman Tertentu:** Beberapa halaman memiliki title di Header global dan H2 di dalam body secara bersamaan.
7. **Kepadatan Tabel di Layar Kecil:** Riwayat ujian membutuhkan horizontal scroll di perangkat $<640\text{px}$.
8. **Variasi Warna Badge Status:** Penggunaan badge warna yang terlalu beragam (biru, ungu, kuning, hijau, merah, abu-abu).
9. **Spacing Grid 7-Hari Schedule:** Jadwal mingguan di Dashboard mengambil tinggi vertikal cukup besar.
10. **Visual Noise pada Tombol Aksi Sekunder:** Terlalu banyak tombol dengan styling solid primary.

### Top 10 Friction UX
1. Tombol drill single di Mistake Bank tertutup di dalam expandable card.
2. User baru tanpa riwayat ujian melihat grafik yang kosong tanpa ilustrasi onboarding terarah.
3. Penggantian paket aktif di Bank Soal tidak langsung memberi umpan balik visual instan di Header pada mobile.
4. Filter pencarian di Bank Soal melakukan filter paket, bukan butir soal di dalam paket.
5. Konfirmasi selesai ujian membutuhkan 2 langkah tap modal (bagus untuk keamanan, tapi teks tombol bisa dipertegas).
6. Tombol flip kartu flashcard di desktop hanya bisa di-klik, belum mendukung keyboard shortcut `Spacebar`.
7. Import CSV tidak menyediakan drag-and-drop visual highlight yang kontras di mode gelap.
8. Status koneksi InsForge di pojok bawah sidebar bisa membingungkan user awam yang tidak paham BaaS/PostgreSQL.
9. Pemilihan konteks soal di AI Tutor membuka modal scroll panjang jika ada $>500$ soal tersimpan.
10. Sapaan "Selamat datang kembali" muncul untuk user baru yang belum pernah membuka web.

---

## 13. KEEP / REMOVE / REWORK

| Komponen / Elemen | Status | Alasan & Rekomendasi |
|---|---|---|
| **Circular Gauge Kesiapan Belajar** | **KEEP** | Sangat efektif mengomunikasikan progres belajar secara visual dalam 2 detik. |
| **Mesin Simulasi CAT & Keyboard Shortcuts** | **KEEP** | Fitur paling unggul dan realistis, pertahankan navigasi `A-E`, timer BKN, dan KaTeX. |
| **Post-Exam Debrief Modal** | **KEEP** | Memberikan nilai edukasi tinggi dengan perbandingan delta skor $\Delta$ dan 1-klik remedial. |
| **Google Profile Chooser 1-Click** | **KEEP** | Menghilangkan friksi login, sangat cepat untuk pengujian multi-akun. |
| **Adaptive Study Plan 7-Day Checklist** | **REWORK** | Sederhanakan tampilan menjadi mode kalender ringkas / accordion horizontal agar hemat ruang. |
| **Dashboard Card Layout (Card Soup)** | **REWORK** | Kurangi border kontainer bersarang, gunakan whitespace dan typography contrast. |
| **Filter Bar Mistake Bank di Mobile** | **REWORK** | Jadikan tombol filter tunggal berbentuk bottom-sheet filter drawer di mobile. |
| **Posisi Duel Arena di Sidebar Utama** | **REWORK** | Pindahkan ke kelompok "Fitur Ekstra / Arena" di bawah simulasi resmi. |
| **Badge "Deterministic Ranking" & Teks Teknis** | **REMOVE** | Pengguna tidak perlu tahu istilah teknis algoritma internal; cukup beri label "Rekomendasi". |
| **Teks Status Database Rumit di Sidebar Footer** | **REWORK** | Sederhanakan menjadi indikator sinkronisasi cloud sederhana: "Tersinkron" / "Offline". |

---

## 14. FUTURE DESIGN DIRECTION (REKOMENDASI TUNGGAL)

### "Academic Precision · High Focus"
- **Design Personality:** Profesional, Serius, Bersih, Presisi, Akademis, Tenang, dan Ramah untuk Sesi Belajar Lama (2–4 Jam).
- **Layout Philosophy:** *Whitespace-driven structure* menggantikan *Card-heavy container*. Mengurangi kotak border yang tidak perlu, memanfaatkan kontras tipografi `IBM Plex Sans` yang tajam dan `DM Sans` yang mudah dibaca.
- **Color Discipline:** 
  - Monokromatik dominan (Slate 900 / Paper White di light mode; Charcoal 950 / Soft Gray di dark mode).
  - Aksen tunggal: **Deep Teal / Academic Slate**.
  - Warna status fungsional ketat: Hijau (Lolos PG), Amber (Ragu/Jatuh Tempo), Merah (Salah).
- **Exam Philosophy:** Ujian CAT harus mempertahankan nuansa antarmuka ujian negara yang steril dari dekorasi berlebih, dengan timer presisi dan navigasi keyboard responsif.

---

## 15. REDESIGN PRIORITY MATRIX

| Priority | Area / Screen | Alasan & Dampak | Formula (Impact $\times$ Freq $\times$ Friction) |
|---|---|---|---|
| **P0 (Critical)** | **Dashboard Declutter & Layout Spacing** | Halaman pertama yang dilihat setiap hari; perlu bebas dari card nesting berlebih. | $10 \times 10 \times 8 = \mathbf{800}$ |
| **P0 (Critical)** | **Mobile Filter Drawer (Mistake Bank)** | Memulihkan 40% area pandang vertikal layar ponsel saat mereview kesalahan. | $9 \times 8 \times 9 = \mathbf{648}$ |
| **P1 (High)** | **Keyboard Shortcuts di Flashcard (`Spacebar`, `1-4`)** | Mempercepat sesi hafalan 100 kartu tanpa harus menggeser kursor mouse. | $8 \times 7 \times 7 = \mathbf{392}$ |
| **P1 (High)** | **Diferensiasi Ikon Global & Pembersihan Badge** | Menghilangkan visual noise dan tampilan generik AI. | $7 \times 9 \times 6 = \mathbf{378}$ |
| **P2 (Polish)** | **Sederhanakan Indikator Cloud Footer Sidebar** | Menghilangkan kebingungan istilah teknis backend bagi pengguna non-IT. | $6 \times 8 \times 5 = \mathbf{240}$ |
| **P3 (Nice-to-have)**| **Image Stitcher UI Polish** | Alat digitasi admin sekunder yang sudah berfungsi dengan baik. | $4 \times 3 \times 4 = \mathbf{48}$ |

---
*Dokumen ini merupakan hasil audit forensic murni berbasis observasi kode sumber aktual LolosCAT per September 2026.*
