# LolosCAT Design System
> **Version:** 3.0.0 (Academic Precision Edition)  
> **Status:** Single Source of Truth for Total UI/UX Redesign  
> **Primary Design Direction:** *"Academic Precision · High Focus"*  
> **Domain:** Platform Persiapan Ujian Seleksi CPNS & PPPK (Formasi Arsiparis Ahli Pertama & SKD Kedinasan)

---

## 1. Design Philosophy

Platform persiapan seleksi Aparatur Sipil Negara (CPNS/PPPK) menuntut tanggung jawab psikologis dan fungsional yang tinggi. Pengguna menghabiskan 2 hingga 4 jam per hari di depan layar, membaca ratusan soal kasus panjang (*Higher Order Thinking Skills* / HOTS), menghitung angka numerik, dan menghafalkan regulasi kearsipan yang padat.

### Pilar Filosofi Desain LolosCAT:
1. **Academic Seriousness Over Playful Gimmicks:** Antarmuka harus memberikan wibawa, ketenangan akademis, dan rasa percaya diri layaknya berada di ruang belajar universitas atau perpustakaan modern.
2. **Tactile Clarity (Kejelasan Fisik Taktil):** Mengadopsi prinsip umpan balik fisik dari *Neo-Brutalist Soft* (border tegas, solid offset shadow halus, dan elevasi saat ditekan), namun dalam takaran yang disiplin dan profesional—bukan seperti tombol permainan anak-anak.
3. **Ergonomic Eye Comfort (Anti-Kelelahan Mata):** Menghindari latar putih murni 100% (*pure blinding white*) dan latar hitam pekat terminal (*AMOLED black*). Menggunakan kanvas kertas hangat (*Warm Paper White* / `#F8F9FA`) pada mode terang dan arang studi (*Study Charcoal* / `#0F1115`) pada mode malam.
4. **Instant Diagnostic Value:** Setiap halaman harus menjawab status belajar pengguna dalam 3 detik pertama tanpa menyembunyikan metrik di balik animasi berlebih atau istilah teknis yang membingungkan.
5. **Sterile Exam Isolation:** Mode ujian simulasi CAT BKN harus steril dari segala dekorasi, animasi pesta, atau gangguan antarmuka yang tidak ada pada ruang ujian resmi CAT negara.

---

## 2. Brand Personality

- **Otoritatif & Kredibel:** Menggunakan terminologi resmi BKN, KemenPAN-RB, dan ANRI (UU No. 43/2009).
- **Fokus & Tenang:** Tidak ada pop-up mencolok, banner promosi bergerak, atau warna neon yang mengganggu konsentrasi belajar.
- **Transparan & Akurat:** Tidak membuat janji palsu kelulusan (*no fake guarantees*); status kesiapan selalu didasarkan pada bukti riil jumlah simulasi.
- **Humanis & Mendorong:** Memberikan umpan balik yang konstruktif saat peserta gagal melewati passing grade, mengarahkan langsung ke tindakan remedial konkret.

---

## 3. Visual DNA

Menyerap DNA fisik taktil referensi tanpa meniru estetika game:

```
+-------------------------------------------------------------------------+
|                              VISUAL DNA MATRIX                          |
+-----------------------------------+-------------------------------------+
| DITERIMA & DIADAPTASIKAN          | DITOLAK / DILARANG                  |
+-----------------------------------+-------------------------------------+
| • Solid offset shadow halus (2px) | • Solid shadow tebal 4px-6px kartun |
| • Border 1px-1.5px Slate berwibawa| • Border 2px-3px warna-warni        |
| • Active pressed state (-1px Y)   | • Animasi konfeti / reward game     |
| • Warm off-white canvas (#F8F9FA) | • Baloo 2 / Bubble display font     |
| • Direct keyboard shortcuts       | • Sound synthesizer / game buzzer   |
| • High contrast typography        | • Mystery box / Game gamification   |
| • Whitespace-driven separation    | • Card-soup (kotak di dalam kotak)  |
+-----------------------------------+-------------------------------------+
```

---

## 4. Color System

Disiplin warna fungsional ketat: setiap warna memiliki peran semantik yang tidak boleh dicampuradukkan.

### A. Foundation & Canvas Tokens
| Token | Light Theme | Dark Theme | Fungsi & Penempatan |
|---|---|---|---|
| `--color-surface` | `#F8F9FA` (Warm Paper) | `#0F1115` (Charcoal) | Background kanvas utama seluruh aplikasi |
| `--color-surface-container` | `#FFFFFF` (Clean White) | `#171A20` (Elevated) | Latar belakang modul, panel, dan kartu utama |
| `--color-surface-subtle` | `#F1F3F5` (Soft Gray) | `#1D2128` (Muted) | Latar belakang tabel header, input field, bar progress |
| `--color-surface-border` | `#E5E7EB` (Hairline) | `#2A3038` (Deep Line)| Garis pemisah, border tombol, dan outline kartu |
| `--color-on-surface` | `#0F172A` (Slate 900) | `#F2F4F7` (Soft Light)| Teks utama judul dan soal ujian (Kontras $> 14:1$) |
| `--color-secondary` | `#4B5563` (Slate 600) | `#9CA3AF` (Gray 400) | Teks pendukung, pembahasan, deskripsi (Kontras $> 4.8:1$) |
| `--color-muted` | `#9CA3AF` (Gray 400) | `#6B7280` (Gray 500) | Metadata sekunder, nomor halaman, ikon pasif |

### B. Brand & Primary Action Tokens
| Token | Light Theme | Dark Theme | Fungsi & Penempatan |
|---|---|---|---|
| `--color-primary` | `#0F172A` (Navy Slate) | `#5DD6C0` (Mint Teal) | Tombol CTA utama (Single Primary CTA per View) |
| `--color-primary-hover` | `#1E293B` (Slate 800) | `#48BFA9` | Hover state tombol utama |
| `--color-primary-active` | `#020617` (Deep Black) | `#21B8A5` | State saat tombol ditekan (pressed) |
| `--color-accent` | `#0D9488` (Academic Teal)| `#5DD6C0` (Mint Teal) | Aksen fokus, indikator tab aktif, highlight topik |
| `--color-accent-soft` | `#F0FDFA` (Teal Wash) | `rgba(93,214,192,0.1)`| Background badge rekomendasi dan selected option |

### C. Semantic Learning & Status Tokens
| State / Status | Foreground | Background (Light) | Background (Dark) | Kriteria Penggunaan |
|---|---|---|---|---|
| **Lolos PG / Benar** | `#059669` (Emerald 600) | `#ECFDF5` | `rgba(16,185,129,0.15)` | Skor $\ge$ Passing Grade, Jawaban Benar, Mastery $>80\%$ |
| **Peringatan / Ragu**| `#D97706` (Amber 600) | `#FFFBEB` | `rgba(245,158,11,0.15)` | Jawaban Ragu CAT, Jatuh Tempo Flashcard, Borderline |
| **Gagal / Salah** | `#DC2626` (Rose 600) | `#FEF2F2` | `rgba(239,68,68,0.15)` | Skor $<$ Passing Grade, Soal Salah Mistake Bank |
| **Sulit / Bookmark** | `#7C3AED` (Purple 600) | `#F5F3FF` | `rgba(124,58,237,0.15)` | Soal ditandai bintang untuk review mendalam |

### D. CAT Exam Palette Colors (Standar BKN)
- **Sudah Dijawab:** `bg-emerald-600 text-white border-emerald-700`
- **Belum Dijawab:** `bg-surface-container text-on-surface border-surface-border`
- **Ragu-ragu:** `bg-amber-500 text-slate-950 border-amber-600`
- **Sedang Aktif:** `ring-2 ring-primary ring-offset-2 font-bold`
- **Ditandai Sulit:** Dot ungu / ikon bintang di pojok nomor

---

## 5. Typography System

Menggunakan dua keluarga font open-source berstandar internasional yang telah teruji keterbacaannya pada dokumen hukum dan matematika teknis.

```
Font Display & Heading : "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif
Font Body & Interface  : "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif
Font Data & Timer      : "JetBrains Mono", monospace
Font Math Engine       : "KaTeX_Math", KaTeX font bundle
```

### Hierarchy & Type Scale:
| Level | Font Family | Ukuran | Weight | Line-Height | Letter-Spacing | Penggunaan Utama |
|---|---|---|---|---|---|---|
| **Display Hero** | IBM Plex Sans | `32px` (2rem) | `800` (Bold) | `1.2` | `-0.025em` | Skor total Post-Exam, Angka Readiness Gauge |
| **H1 (Page Title)** | IBM Plex Sans | `24px` (1.5rem) | `700` (Bold) | `1.3` | `-0.02em` | Judul utama halaman (Dashboard, Bank Soal) |
| **H2 (Section)** | IBM Plex Sans | `18px` (1.125rem)| `600` (Semibold) | `1.4` | `-0.01em` | Judul seksi kartu, nama subtes (TWK/TIU/TKP) |
| **H3 (Sub-section)**| IBM Plex Sans | `15px` (0.9375rem)| `600` (Semibold) | `1.4` | `0` | Judul butir sub-bab latihan, header modal |
| **Question Body** | DM Sans | `16px` (1rem) | `400` / `500` | `1.65` | `0` | **Teks butir soal ujian & opsi pilihan ganda** |
| **Body Medium** | DM Sans | `14px` (0.875rem) | `400` (Regular) | `1.5` | `0` | Pembahasan soal, teks paragraf, deskripsi paket |
| **Body Small** | DM Sans | `12px` (0.75rem) | `400` / `500` | `1.4` | `0` | Metadata pendukung, tanggal riwayat ujian |
| **Label Caps** | DM Sans | `11px` (0.6875rem)| `700` (Bold) | `1.2` | `+0.05em` (Caps)| Header kolom tabel, kategori subtes (ALL CAPS) |
| **Timer Display** | JetBrains Mono | `20px` (1.25rem) | `700` (Bold) | `1.0` | `-0.02em` | **Countdown timer ujian CAT (01:40:00)** |
| **Numeric Data** | JetBrains Mono | `13px` / `14px` | `600` (Medium) | `1.2` | `0` | Poin nilai, persentase akurasi, waktu/soal |

---

## 6. Spacing System

Kelipatan 4px konsisten untuk menjaga irama vertikal (*vertical rhythm*):

| Token | Nilai | Penggunaan Khusus |
|---|---|---|
| `space-1` | `4px` | Gap antar-ikon dan teks, padding badge mikro |
| `space-2` | `8px` | Gap antar-elemen form, padding pill status |
| `space-3` | `12px` | Spacing antar-opsi pilihan ganda, padding card ringkas |
| `space-4` | `16px` | Padding standar kartu konten, gap grid 2-kolom |
| `space-5` | `20px` | Padding seksi dashboard, jarak antar-paragraf soal |
| `space-6` | `24px` | Padding container desktop, jarak antar-seksi besar |
| `space-8` | `32px` | Margin pemisah blok utama pada layar lebar |
| `space-12`| `48px` | Jarak pembuka halaman hero / header utama |
| `space-16`| `64px` | Spacing kosong empty state |

---

## 7. Shape & Elevation (Tactile Refinement)

### A. Border Radius
- **Radius SM (`6px`):** Badge status, nomor palette 1–110, chip filter, checkbox.
- **Radius MD (`10px`):** Tombol aksi standar, input field, kartu opsi pilihan ganda.
- **Radius LG (`14px`):** Card container konten, dialog modal, panel countdown timer.
- **Radius Full (`9999px`):** Progress bar pill, avatar bulat inisial pengguna.

### B. Border Philosophy
- Seluruh card, tombol, dan panel memiliki border tegas: `1px solid var(--color-surface-border)` (Mode Terang `#E5E7EB`, Mode Gelap `#2A3038`).
- Pada opsi yang dipilih atau state fokus aktif: `border-primary` dengan ketebalan `1.5px` hingga `2px`.

### C. Tactile Shadows (Solid Offset 3D)
- **Subtle Shadow (Default Cards):** `box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);`
- **Tactile Button (Primary Action):** `box-shadow: 0 2px 0 0 #0F172A;` (Terasa seperti tombol fisik kokoh).
- **Pressed State (Active Click):** `transform: translateY(1px); box-shadow: 0 1px 0 0 #0F172A;`
- **Modal Dialog Elevation:** `box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25), 0 8px 10px -6px rgba(0, 0, 0, 0.2);`

---

## 8. Button System

### Aturan Utama: SATU Primary CTA per View
Setiap layar hanya boleh memiliki **satu tombol dengan varian Primary Solid**. Aksi sekunder wajib menggunakan Secondary Outline atau Tertiary Ghost untuk mencegah kebingungan hierarki.

```
+-------------------------------------------------------------------------+
|                              BUTTON VARIANTS                            |
+-------------------+-----------------------------------------------------+
| Varian            | Tampilan Visual & Interaksi                         |
+-------------------+-----------------------------------------------------+
| **Primary**       | bg-primary text-on-primary border-primary           |
|                   | shadow-tactile hover:-translate-y-0.5 active:down   |
+-------------------+-----------------------------------------------------+
| **Secondary**     | bg-surface border-surface-border text-on-surface    |
|                   | hover:bg-surface-subtle hover:border-slate-400      |
+-------------------+-----------------------------------------------------+
| **Tertiary/Ghost**| bg-transparent text-secondary hover:text-on-surface |
|                   | hover:bg-surface-subtle (Tanpa border)              |
+-------------------+-----------------------------------------------------+
| **Destructive**   | bg-rose-50 border-rose-200 text-rose-600            |
|                   | hover:bg-rose-100 (Khusus reset data/hapus riwayat) |
+-------------------+-----------------------------------------------------+
| **Exam Option**   | bg-surface border-surface-border text-on-surface    |
|                   | selected: bg-primary/5 border-primary ring-1        |
+-------------------+-----------------------------------------------------+
```

- **Tinggi Tombol Minimum:** `40px` (Desktop), `48px` (Mobile touch target).
- **Loading State:** Menampilkan spinner putar `progress_activity` dengan teks *"Memproses..."* dan `disabled:opacity-60 pointer-events-none`.

---

## 9. Card & Container System (Anti Card-Soup)

Audit UI/UX menemukan bahwa membungkus setiap 2 baris teks ke dalam kotak border terpisah menciptakan kelelahan visual (*card-soup syndrome*). 

### Panduan Ketat Penggunaan Kontainer:
1. **Gunakan Card HANYA untuk Unit Interaktif Independen:**
   - Paket soal di Bank Soal (dapat diklik untuk mulai).
   - Kartu deck Flashcard (dapat diklik untuk belajar).
   - Kotak pertanyaan simulasi aktif.
   - Modal dialog dan dropdown menu.
2. **Gunakan Plain Section + Whitespace + Hairline Dividers untuk:**
   - Diagnosis subtes TWK/TIU/TKP di Dashboard (tampilkan sebagai baris tabel analitik terstruktur, bukan 3 kartu kotak bersarang).
   - Metrik akurasi dan kecepatan (tampilkan sebagai baris statistik horizontal).
   - Jadwal mingguan (tampilkan sebagai checklist linear bersih dengan garis pemisah tipis).
3. **Kapan TIDAK Menggunakan Kontainer:**
   - Judul halaman dan breadcrumb (langsung di atas kanvas).
   - Status kesiapan (menyatu secara organik dengan header ringkasan).

---

## 10. Badge & Status System

### Reduksi Badge (Hapus Badge Tidak Perlu):
- ❌ **DILARANG:** Menumpuk 3-4 badge kecil berderet di satu kartu (cth: "TARGET SKD", "472/550", "ARSIPARIS", "STANDAR BKN", "DETERMINISTIC RANKING").
- ❌ **DILARANG:** Menampilkan jargon internal algoritma seperti *"Deterministic Ranking"* atau *"Jaccard Duplicate"*.
- ✅ **STANDAR:** Gunakan teks metadata biasa (*"30 Soal · 30 Menit · Standar BKN"*), cukup 1 badge fungsional jika mutlak diperlukan (misal: `"LULUS PG"` atau `"REMEDIAL"`).

### Semantic Status Badges Resmi:
| Label Badge | Styling | Kriteria Pemakaian |
|---|---|---|
| `✓ LULUS PG` | `bg-emerald-50 text-emerald-700 border-emerald-200` | Nilai simulasi CAT melampaui seluruh ambang batas |
| `BELUM LULUS` | `bg-rose-50 text-rose-700 border-rose-200` | Salah satu atau seluruh subtes di bawah PG |
| `AMBIL ULANG` | `bg-amber-50 text-amber-800 border-amber-200` | Soal salah berulang $\ge 2\times$ di Mistake Bank |
| `JATUH TEMPO` | `bg-amber-50 text-amber-800 border-amber-200` | Kartu flashcard siap direview hari ini |
| `ADMIN` | `bg-slate-900 text-white` (Dark: `bg-teal-400 text-slate-950`)| Hak akses administrator paket soal |

---

## 11. Iconography System

Gunakan Material Symbols Outlined dengan aturan satu makna semantik tunggal:

```
+-------------------------------------------------------------------------+
|                        SEMANTIC ICON MAPPING                            |
+---------------------+-----------------------+---------------------------+
| Konteks / Fitur     | Ikon Tunggal          | Makna Semantik            |
+---------------------+-----------------------+---------------------------+
| Kesiapan & Diagnosis| `speed` / `analytics` | Pengukuran & Performa     |
| AI Tutor Asisten    | `auto_awesome`        | Kecerdasan Buatan / Solusi|
| Simulasi CAT        | `timer`               | Ujian Berbatas Waktu      |
| Mistake Bank        | `assignment_late`     | Butir Soal Perlu Evaluasi |
| Flashcards SKB      | `style`               | Kartu Belajar / Hafalan   |
| Silabus & Latihan   | `menu_book`           | Modul Bab & Sub-Bab       |
| Bank Soal & Paket   | `folder_open`         | Arsip Repositori Paket    |
| Riwayat & Nilai     | `history`             | Log Kronologis Sesi       |
| Duel Arena 1v1      | `sports_esports`      | Arena Kompetisi           |
| Leaderboard         | `leaderboard`         | Peringkat Nasional        |
| Pengaturan & Backup | `settings`            | Konfigurasi & Integrasi   |
+---------------------+-----------------------+---------------------------+
```
*(Catatan: Ikon `psychology` hanya digunakan untuk identitas brand LolosCAT, tidak diduplikasi pada 5 fitur berbeda).*

---

## 12. Layout System

### Grid & Max-Width:
- **Max Content Width:** `1200px` (Mencegah baris teks soal terlalu lebar yang melelahkan mata).
- **Desktop Grid:** 12-kolom (`gap-6` / 24px).
  - Kolom Utama: 8 kolom (Area soal, rencana belajar adaptif, analitik mendalam).
  - Kolom Samping: 4 kolom (Kesiapan ringkas, target skor, quick actions).
- **Tablet Grid (768px - 1024px):** 1-kolom fleksibel dengan susunan stacked terurut logis.
- **Mobile Layout (<640px):** 1-kolom linear, padding sisi `16px`, navigasi via drawer dan bottom-sheet.

---

## 13. Navigation System (Information Architecture)

Struktur navigasi sidebar 4 kelompok terprioritas:

```
┌──────────────────────────────────────────────┐
│  [Logo] LolosCAT                             │
│  Study Workspace · CPNS Arsiparis            │
├──────────────────────────────────────────────┤
│  BELAJAR & PERSIAPAN                         │
│  ├─ 📊 Dashboard                             │
│  ├─ 📖 Modul Latihan (Silabus Sang Tutor)    │
│  ├─ ⚠️ Mistake Bank [Counter Badge]          │
│  └─ 🗂️ Flashcards SKB [Due Badge]            │
├──────────────────────────────────────────────┤
│  SIMULASI & EVALUASI                         │
│  ├─ ⏱️ Simulasi CAT BKN (110 Soal)           │
│  ├─ 📜 Riwayat & Evaluasi Nilai              │
│  └─ 🏆 Leaderboard CAT                       │
├──────────────────────────────────────────────┤
│  FITUR EKSTRA & AI                           │
│  ├─ ✨ AI Tutor Bedah Soal (BYOK)            │
│  ├─ 🎮 Duel Arena 1v1                        │
│  └─ 📁 Bank Soal & Paket                     │
├──────────────────────────────────────────────┤
│  PENGATURAN & ALAT                           │
│  ├─ ⚙️ Pengaturan, Tema & Cloud              │
│  └─ 📤 Digitasi & Import Soal (Admin)        │
├──────────────────────────────────────────────┤
│  [Status Sinkronisasi Cloud: Tersinkron ✓]   │
└──────────────────────────────────────────────┘
```

---

## 14. Dashboard Design System

Dashboard dirancang untuk menjawab 3 pertanyaan krusial dalam 5 detik:

```
┌─────────────────────────────────────────────────────────────────────────┐
│ GREETING & STREAK: Halo, [Nama] · 🔥 3 Hari Beruntun                    │
├─────────────────────────────────────────────────────────────────────────┤
│ [1. STATUS KESIAPAN]                                                    │
│  Gauge 78% · Kesiapan Moderat · TWK: +10 | TIU: -5 | TKP: +12          │
│  CTA UTAMA: [ MULAI SIMULASI CAT 110 SOAL → ]                           │
├───────────────────────────────────────────────────┬─────────────────────┤
│ [2. TUGAS HARI INI & JADWAL ADAPTIF]              │ [3. TARGET PROG]    │
│  • Hari Ini: Drill 15 Soal Deret Angka TIU [MULAI]│  432 / 550 Target   │
│  • Besok: Review 20 Kartu UU 43/2009              │  TWK:75 TIU:75 TKP:182│
│  • Lusa: Simulasi CAT Lengkap                     ├─────────────────────┤
├───────────────────────────────────────────────────┤ [4. QUICK TOOLS]    │
│ [5. TOP WEAK AREAS (Subtopik Sering Salah)]       │  • AI Bedah Soal    │
│  1. TIU: Silogisme (Akurasi 40%)   [DRILL]        │  • Mistake Bank (12)│
│  2. TWK: Sejarah BPUPKI (Akurasi 45%) [DRILL]     │  • Duel Arena       │
└───────────────────────────────────────────────────┴─────────────────────┘
```

---

## 15. Mistake Bank System

### Desktop Layout:
- Bar filter horizontal 1 baris: `[Kategori: Semua] [Status: Belum Tuntas] [Subtopik: Semua] [Cari...]`.
- CTA Utama menonjol di kanan atas: **"Mulai Drill Batch Soal Salah (X Soal)"**.
- Kartu soal salah menampilkan: Alasan kesalahan, tag subtopik, jumlah salah dijawab, tombol toggle *"Lihat Pembahasan"*, dan tombol *"Drill Butir Ini"*.

### Mobile Layout:
- Mengganti 4 baris dropdown statis dengan **1 Tombol Filter Ringkas + Active Filter Badges**:
  - `[ 🔍 Filter & Urutkan (2 Aktif) ]` $\rightarrow$ Membuka **Bottom Sheet Filter**.
  - Area layar ponsel 100% dialokasikan untuk daftar soal dan tombol aksi drill di bagian bawah jempol.

---

## 16. Study & Flashcard System

### Interface Belajar Kartu Hafalan:
- **Ukuran Kartu Flip:** `max-w-xl`, aspek rasio proporsional, border `1px solid var(--color-surface-border)`.
- **Interaksi Flip:** Animasi CSS 3D halus (200ms) saat kartu diklik atau saat menekan tombol `Spacebar`.
- **Kontrol Rating Spaced Repetition (SM-2):**
  - Tombol `[1] Lupa (Merah)` $\rightarrow$ Interval 1 hari.
  - Tombol `[2] Sulit (Kuning)` $\rightarrow$ Interval 2 hari.
  - Tombol `[3] Sedang (Biru)` $\rightarrow$ Interval 4 hari.
  - Tombol `[4] Mudah (Hijau)` $\rightarrow$ Interval 7 hari.
- **Desktop Shortcut Hint:** Tertera label kecil `[Space] Balik · [1-4] Nilai` di bawah kartu.

---

## 17. Question Bank & Latihan System

- Hierarki terstruktur: **Subtes (TWK/TIU/TKP/SKB) $\rightarrow$ Modul Materi $\rightarrow$ Sub-Bab $\rightarrow$ Drill Cepat**.
- Kartu paket soal menampilkan judul, jumlah soal, estimasi durasi, dan rasio kelulusan peserta terdahulu tanpa badge teknis yang membingungkan.

---

## 18. CAT Exam Design System (Sterile & Precise)

Area simulasi ujian adalah inti integritas LolosCAT:

```
┌─────────────────────────────────────────────────────────────────────────┐
│ HEADER CAT: Simulasi SKD CPNS 2026               ⏱️ SISA WAKTU: 01:24:15│
├───────────────────────────────────────────────┬─────────────────────────┤
│ SOAL NO. 42 / 110 [TIU - Kemampuan Numerik]  │ PALETTE NOMOR SOAL      │
│                                               │ [ 1] [ 2] [ 3] [ 4] [ 5]│
│ Diketahui deret bilangan: 3, 7, 15, 31, ...   │ [ 6] [ 7] [ 8] [ 9] [10]│
│ Berapakah nilai suku ke-7?                    │ ...                     │
│ Formula rujukan: U_n = 2^n - 1                │ [41] [42]*[43] [44] [45]│
│                                               │                         │
│ (A) 127                                       │ Legend:                 │
│ (B) 255                                       │ ■ Dijawab (Hijau)       │
│ (C) 511                                       │ ■ Ragu-ragu (Kuning)    │
│ (D) 1023                                      │ ■ Belum Dijawab (Putih) │
│ (E) 2047                                      │ ★ Sulit (Ungu)          │
├───────────────────────────────────────────────┴─────────────────────────┤
│ FOOTER: [← Sebelumnya (P)]  [Ragu-ragu (R)]  [Selanjutnya (N) →] [SELESAI]│
└─────────────────────────────────────────────────────────────────────────┘
```

- **Peringatan Timer:** Berubah menjadi warna amber pada 5 menit terakhir dan merah berkedip pada 1 menit terakhir.
- **Double-Submit Protection:** Modal konfirmasi selesai ujian mengunci tombol dengan status loading saat kalkulasi berlangsung.

---

## 19. Post-Exam Debrief System

Alur analisis pasca-ujian terstruktur logis:
1. **Hasil Akhir & Status PG:** Skor Total vs Ambang Batas Resmi (TWK 65, TIU 80, TKP 166).
2. **Kartu Komparasi $\Delta$:** Perubahan performa terhadap simulasi sebelumnya (cth: *TWK naik +15 poin, TIU turun -5 poin*).
3. **Analisis Pacing Waktu:** Rata-rata detik per butir soal vs target 54 detik BKN.
4. **Subtopik Terlemah:** Daftar materi yang langsung disinkronkan ke Mistake Bank.
5. **Aksi Selanjutnya (Next Action):** Tombol 1-klik **"Bedah Soal Salah di Mistake Bank"**.

---

## 20. Readiness Engine 2.0 System

Tingkat kepastian kesiapan (*Evidence Confidence*) wajib transparan:
- `STRONG_EVIDENCE` ($\ge 5$ simulasi CAT lengkap): Proyeksi akurat.
- `MODERATE_EVIDENCE` (3–4 simulasi): Estimasi dalam pengujian.
- `LIMITED_EVIDENCE` ($< 3$ simulasi): Indikator awal, belum cukup data.
- **Mandatory Disclaimer:** *"Proyeksi kesiapan berdasarkan simulasi internal, bukan jaminan mutlak kelulusan seleksi resmi BKN."*

---

## 21. Mobile System & Responsive Breakpoints

### Breakpoint Matrix:
| Breakpoint | Lebar Layar | Strategi Layout & Adaptasi UX |
|---|---|---|
| **XS (Mobile Ringkas)** | `320px - 375px` | 1-Kolom ketat, font body 15px, padding 12px, tombol fixed footer |
| **SM (Mobile Standar)** | `376px - 639px` | 1-Kolom luas, palette ujian via Bottom Sheet modal |
| **MD (Tablet)** | `640px - 767px` | 2-Kolom kartu paket, sidebar collapsible drawer |
| **LG (Laptop Ringkas)** | `768px - 1023px`| Sidebar desktop aktif (220px), layout 2-kolom analitik |
| **XL (Desktop Standar)**| `1024px - 1439px`| Sidebar 260px, konten max-width 1200px, 12-kolom grid |
| **2XL (Layar Lebar)** | $\ge 1440px$ | Konten terpusat (centered), margin samping proporsional |

---

## 22. Accessibility (WCAG 2.1 AA)

- **Rasio Kontras Teks:** Minimal `4.5:1` untuk teks normal, minimal `3:1` untuk teks besar ($>18\text{px}$).
- **Focus Visible:** Outline ring `2px solid var(--color-primary)` dengan offset `2px` pada setiap elemen yang menerima navigasi tab keyboard.
- **Indikator Non-Warna:** Status benar/salah selalu disertai ikon ceklis `✓` / silang `✗` dan teks keterangan, tidak mengandalkan warna semata.
- **Reduced Motion:** Mendukung `@media (prefers-reduced-motion: reduce)` dengan mematikan seluruh animasi transisi.

---

## 23. Motion & Animation System

- **CAT Exam Session:** **Zero Motion** (Transisi 0ms untuk pergantian nomor soal dan pemilihan opsi demi keandalan mutlak).
- **Study & Dashboard Session:** Subtle Micro-Interactions (150ms ease-out untuk hover tombol, 200ms ease-in-out untuk flip flashcard).
- **Modal Dialog:** Zoom-in halus (150ms, scale 95% $\to$ 100%).

---

## 24. Component Library Inventory

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        CORE COMPONENT REGISTRY                          │
├─────────────────┬───────────────────────────────────────────────────────┤
│ Kategori        | Komponen & Tanggung Jawab UX                          │
├─────────────────┼───────────────────────────────────────────────────────┤
│ **Layout**      | `AppShell`, `Header`, `Sidebar`, `MobileNavDrawer`    │
│ **Primitives**  | `Button`, `Input`, `Select`, `Checkbox`, `Tabs`       │
│ **Exam Engine** | `QuestionPanel`, `OptionButton`, `Timer`, `Palette`   │
│ **Diagnostics** | `ReadinessGauge`, `SubtestCard`, `PostExamDebrief`    │
│ **Study Tools** | `Flashcard3D`, `MistakeCard`, `AdaptivePlanChecklist` │
│ **Feedback**    | `Modal`, `BottomSheet`, `Toast`, `EmptyState`         │
└─────────────────┴───────────────────────────────────────────────────────┘
```

---

## 25. Screen Architecture Blueprint (17 Screens)

1. **Login (`/login`):** Form autentikasi bersih + 1-click Google Profile Chooser.
2. **Dashboard (`/`):** Readiness index $\rightarrow$ Today's target $\rightarrow$ Subtest analytics $\rightarrow$ Adaptive plan.
3. **Simulasi CAT (`/simulasi-cat`):** Area soal bebas distraksi, palette nomor, timer BKN, keyboard navigation.
4. **Post-Exam Debrief (Modal):** Rekapitulasi skor vs PG, komparasi delta $\Delta$, 1-klik Mistake Bank.
5. **Mistake Bank (`/mistake-bank`):** Priority queue $P$-score, mode blind review, batch remedial drill.
6. **Flashcards (`/flashcards`):** Grid deck regulasi kearsipan, kartu jatuh tempo, metrik mastery.
7. **Flashcard Study (`/flashcards/study/:id`):** 3D flip card, rating spaced repetition 1–4, keyboard shortcut.
8. **Modul Latihan (`/latihan`):** Silabus resmi buku Sang Tutor, indikator sub-bab, drill materi.
9. **Bank Soal (`/bank-soal`):** Repositori paket latihan, rekomendasi adaptif, audit kualitas soal.
10. **Riwayat Ujian (`/riwayat-ujian`):** Arsip analitis skor per subtes, grafik tren longitudinal.
11. **Leaderboard (`/leaderboard`):** Podium top 3 nasional, live ranking dari database InsForge.
12. **Duel Arena (`/duel`):** Mode kuis 1v1 turn-based, avatar, power-up kartu, bot AI challenge.
13. **AI Tutor (`/ai-tutor`):** Chat konsultasi bedah soal CPNS & regulasi kearsipan (Gemini/Groq BYOK).
14. **Settings (`/settings`):** Tema (Terang/Gelap), konfigurasi cloud InsForge, manajemen backup JSON.
15. **Import Soal (`/import`):** Validasi format JSON/CSV buku cetak, sanitasi formula spreadsheet.
16. **Image Stitcher (`/stitcher`):** Canvas penyambung screenshot tabel/soal bertingkat ke WebP.
17. **Auth Modal (`AuthModal`):** Login cepat tanpa navigasi pindah halaman.

---

## 26. Design Anti-Patterns (Explicit Blacklist)

- ❌ **Card Soup:** Dilarang menempatkan border card di dalam border card secara bersarang tanpa alasan fungsional.
- ❌ **Badge Overload:** Dilarang menempelkan lebih dari 1 badge teks kecil pada header kartu.
- ❌ **Gamifikasi di Ujian Resmi:** Dilarang menampilkan efek suara game, konfeti, atau animasi reward di dalam simulasi CAT.
- ❌ **Jargon Teknis di UI Publik:** Dilarang menampilkan istilah *"Deterministic Ranking"*, *"Jaccard Metric"*, atau *"PostgreSQL Active"*.
- ❌ **Fake Progress Metrics:** Dilarang menampilkan progress bar atau angka akurasi buatan tanpa data pengerjaan riil.

---

## 27. Migration Strategy (Phased Safe Rollout)

Pelaksanaan redesign total wajib mengikuti urutan dependensi yang aman:

```mermaid
graph TD
    A["Fase 1: Token & Tailwind Theme"] --> B["Fase 2: Shared Component Primitives"]
    B --> C["Fase 3: Shell, Header & Sidebar Navigation"]
    C --> D["Fase 4: Dashboard & Readiness Declutter"]
    D --> E["Fase 5: CAT Simulation & Post-Exam Debrief"]
    E --> F["Fase 6: Mistake Bank & Mobile Bottom-Sheet"]
    F --> G["Fase 7: Study, Flashcards & Latihan Silabus"]
    G --> H["Fase 8: Secondary Screens & Final Release Gate"]
```

---
*Dokumen ini merupakan panduan spesifikasi desain resmi dan tunggal untuk implementasi Total Redesign LolosCAT.*
