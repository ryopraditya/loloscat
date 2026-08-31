# Product Requirements Document (PRD)



Version: 1.0

---

# Document Information



| Field | Value |
| --- | --- |
| Product | **LolosCAT**<br> |
| Version | 1.0.0 (MVP)

 |
| Author | User

 |
| Reviewer | Fira (AI Consultant)

 |
| Status | Approved

 |
| Last Updated | 2026-08-18

 |

---

# Executive Summary



**LolosCAT** adalah aplikasi personal study workspace berbasis web yang dirancang khusus untuk mengoptimalkan persiapan ujian CPNS formasi **Arsiparis Ahli Pertama** bagi seorang guru matematika. Mengadopsi arsitektur *zero-cost*, platform ini menggabungkan simulasi ujian CAT BKN desktop, *Spaced Repetition Flashcards* untuk regulasi kearsipan (UU No. 43/2009 & pedoman ANRI), modul digitasi soal buku cetak (*Sang Tutor*) dengan dukungan uploader JSON dan penggabung gambar otomatis (*image stitcher*), sinkronisasi cloud melalui **Insforge** (Database, Auth, & Storage), serta asisten AI interaktif dengan model Bring-Your-Own-Key (BYOK) berbasis Gemini Free API / Groq.

---

# Background



1. **Transisi Disiplin Ilmu:** Pengguna memiliki kekuatan analitis matematika untuk SKD TIU, tetapi menghadapi tantangan besar dalam menghafal regulasi hukum kearsipan yang sangat terperinci untuk SKB Arsiparis Ahli Pertama.


2. **Keterbatasan Format Fisik Buku Cetak:** Soal latihan dan pembahasan bergambar di buku *Sang Tutor* sulit diulang secara terukur tanpa simulasi waktu nyata berstandar CAT BKN.


3. **Kebutuhan Workspace Terpadu & Hemat Biaya:** Dibutuhkan sistem belajar berbasis desktop yang menyinkronkan data antar-perangkat via Insforge dan memanfaatkan AI secara gratis tanpa biaya langganan.



---

# Vision



Menjadi personal workspace persiapan CPNS terlengkap dan paling efisien yang mengubah materi kearsipan kompleks menjadi hafalan terstruktur, serta menghadirkan simulasi CAT autentik untuk mengamankan peringkat 1 formasi Arsiparis Ahli Pertama.

---

# Goals



## Business Goals



* Mengembangkan platform dengan biaya operasional 0 IDR menggunakan Insforge Free Tier dan Free-Tier LLM APIs.


* Menyediakan arsitektur data fleksibel yang mendukung sinkronisasi cloud dan ekspor/impor file JSON mandiri.



## User Goals



* Mencapai nilai SKD melampaui passing grade aman dan menguasai >85% materi regulasi SKB Arsiparis.


* Mempercepat proses digitasi paket soal dan pembahasan bergambar dari buku *Sang Tutor* ke sistem latihan.



## Success Metrics



* Rata-rata skor simulasi SKB mencapai >400 poin.


* Mengeliminasi 100% kesalahan berulang pada bank soal salah (*Mistake Bank*).



---

# Target Users



## Primary User



* **Persona:** Guru Matematika yang bertransisi mengambil formasi CPNS Arsiparis Ahli Pertama.


* **Pain Points:** Beban hafalan regulasi kearsipan dinamis/statis tinggi, soal bergambar dari buku sering terpotong antar-halaman, dan butuh simulasi ujian berlayar lebar di laptop.


* **Goals:** Belajar terfokus di depan laptop dengan simulasi CAT BKN, drilling soal salah secara otomatis, dan flashcards regulasi ANRI.



---

# Scope



## In Scope



* Autentikasi dan penyimpanan data cloud menggunakan Insforge (Database, Storage, & Auth).


* Simulasi Ujian CAT BKN (Timer per detik, navigasi nomor, ragu-ragu, dan scoring otomatis).


* Modul Import JSON Bank Soal (mendukung teks, gambar, formula, dan pembahasan).


* Smart Image Snipper & Vertical Page Stitcher (penggabung potongan gambar/tabel antar-halaman).


* Modul Hafalan Regulasi Kearsipan (Spaced Repetition Flashcards & Cloze Test).


* Mistake Bank & Smart Remedial (koleksi otomatis setiap soal yang salah dijawab).


* BYOK AI Integration (Gemini Flash API & Groq API via input key mandiri di browser).



## Out of Scope



* Fitur multi-tenant institusi bimbingan belajar komersial.


* Aplikasi mobile native (fokus dioptimalkan untuk desktop/laptop browser).



---

# Functional Requirements



| ID | Requirement | Priority |
| --- | --- | --- |
| FR-001 | Autentikasi pengguna via Insforge Auth (Email/Password & Session Management) | High

 |
| FR-002 | JSON Question Uploader & Validator untuk materi dan soal paket Sang Tutor | High

 |
| FR-003 | Tool Canvas Image Stitcher untuk memotong dan menggabungkan vertikal 2 potongan gambar halaman buku | High

 |
| FR-004 | Upload aset gambar soal/pembahasan ke Insforge Storage Bucket | High

 |
| FR-005 | Engine Simulasi CAT sesuai standar BKN (110 menit SKD, scoring TKP bobot 1-5, TWK/TIU benar 5 salah 0) | High

 |
| FR-006 | Modul SKB Arsiparis Deck (Flashcards Spaced Repetition UU No. 43/2009 & Norma ANRI) | High

 |
| FR-007 | Mistake Bank otomatis yang mengelompokkan soal salah untuk di-drill ulang | High

 |
| FR-008 | BYOK AI Config (Input API key Gemini/Groq di browser untuk AI Explaination pembahasan) | Medium

 |
| FR-009 | Export & Backup data personal ke format file JSON lokal | Medium

 |

---

# Non Functional Requirements



* **Performance:** Transisi antar-soal pada simulasi CAT <50ms dengan state caching lokal.


* **Security:** API Key LLM disimpan di `localStorage` peramban klien dan tidak dikirim ke backend server mana pun selain provider LLM.


* **Availability:** Mendukung pengerjaan ujian secara offline-first saat koneksi terputus dan melakukan sinkronisasi skor ke Insforge setelah terhubung kembali.


* **Storage:** Kompresi gambar otomatis (WebP/JPEG) di sisi klien sebelum di-upload ke Insforge Storage.



---

# User Stories



* **US-01:** Sebagai pengguna, saya ingin mengunggah file JSON soal hasil generate AI dari buku Sang Tutor agar saya tidak perlu mengetik soal satu per satu.


* **US-02:** Sebagai pengguna, saya ingin menggabungkan dua potongan gambar soal yang terpotong halaman agar soal bergambar tampil utuh di simulasi CAT.


* **US-03:** Sebagai pengguna, saya ingin menghafal pasal dan SOP kearsipan melalui flashcards berkala agar materi SKB Arsiparis melekat kuat di ingatan.


* **US-04:** Sebagai pengguna, saya ingin melihat seluruh riwayat soal yang salah dijawab agar saya bisa mengulangi latihan secara terarah.



---

# User Flow



```
[Login via Insforge Auth]
          ↓
[Dashboard Utama: Pilih Mode Latihan / CAT / Flashcards / Import Soal]
          ↓
┌────────────────────────────────┬────────────────────────────────┐
│ Mode Import & Stitcher         │ Mode Simulasi CAT              │
│ 1. Upload JSON / Gambar        │ 1. Load Paket Soal (Cache)     │
│ 2. Stitching gambar terpotong  │ 2. Jalankan Timer Ujian        │
│ 3. Simpan ke Insforge Database │ 3. Submit & Evaluasi Skor      │
└────────────────────────────────┴────────────────────────────────┘
          ↓
[Sinkronisasi Hasil Skor & Mistake Bank ke Insforge Cloud]
          ↓
[Analisis AI Tutor & Drilling Remedial]

```

---

# Features



## Feature 1: JSON Bank Soal & Smart Image Stitcher



### Description



Modul untuk memasukkan paket soal dalam format JSON dan tool canvas interaktif untuk menggabungkan dua gambar potongan soal/pembahasan dari buku cetak menjadi satu gambar utuh.

### Objective



Mempercepat digitalisasi buku latihan *Sang Tutor*.

### Business Value



Menghilangkan hambatan entry data soal secara manual.

### User Value



Soal bergambar dan tabel panjang dari buku dapat dibaca dengan jelas di layar laptop.

### Acceptance Criteria



* JSON yang diunggah divalidasi skemanya sebelum disimpan.


* Tool penggabung gambar dapat menyusun 2 gambar secara vertikal tanpa merusak resolusi dan mengunggahnya ke Insforge Storage.



## Feature 2: Engine Simulasi CAT BKN



### Description



Antarmuka simulasi ujian resmi BKN dengan navigasi nomor, penanda ragu-ragu, hitung mundur waktu, dan sistem penilaian otomatis.

### Objective



Membangun manajemen waktu dan kesiapan mental ujian.

### Acceptance Criteria



* Perhitungan nilai SKD (TWK, TIU, TKP) dan SKB sesuai rumus passing grade BKN.


* Soal yang dijawab salah otomatis dimasukkan ke dalam daftar *Mistake Bank*.



## Feature 3: SKB Arsiparis Spaced Repetition



### Description



Modul kartu hafalan regulasi kearsipan (UU No. 43/2009, Jadwal Retensi Arsip, Pengolahan Arsip Dinamis/Statis) dengan sistem interval pengulangan otomatis.

### Objective



Menguasai terminologi kearsipan secara cepat dan terstruktur.

---

# Data Requirement



* **Input:** File JSON soal, file gambar (PNG/JPG/WebP), input teks formasi, kunci jawaban.


* **Output:** Rekap skor CAT, statistik akurasi per sub-kategori, daftar remedial soal.


* **Storage:** Insforge PostgreSQL DB untuk metadata/soal, Insforge Storage untuk aset gambar.



---

# Database Impact (Insforge Schema)



* **`users`**: `id`, `email`, `created_at`

* **`question_packages`**: `id`, `user_id`, `title`, `category` (SKD/SKB), `created_at`

* **`questions`**: `id`, `package_id`, `text`, `image_url`, `options` (JSONB), `correct_answer`, `discussion_text`, `discussion_image_url`, `tags`

* **`exam_results`**: `id`, `user_id`, `package_id`, `total_score`, `breakdown` (JSONB), `time_spent`, `completed_at`

* **`mistake_bank`**: `id`, `user_id`, `question_id`, `wrong_count`, `is_resolved`, `last_attempt_at`


---

# AI Requirement



* **BYOK Provider:** Google Gemini 1.5/2.0 Flash (Free API) & Groq Cloud API.


* **Prompt Engine:** Template prompt khusus untuk membedah pasal kearsipan, memberikan analogi sederhana, dan menganalisis opsi nilai 5 pada soal TKP.



---

# Security



* **Authentication:** Manajemen sesi token JWT via Insforge Auth.


* **Client Key Privacy:** API Key LLM disimpan eksklusif pada storage browser pengguna.


* **Data Isolation:** Row-Level Security (RLS) di Insforge untuk memastikan pengguna hanya bisa mengakses bank soal miliknya sendiri.



---

# Risks



| Risk | Impact | Mitigation |
| --- | --- | --- |
| Ukuran gambar dari buku terlalu besar di cloud | High | Kompresi WebP otomatis di browser sebelum upload ke Insforge Storage

 |
| Limit kuota Free API Gemini tercapai saat evaluasi intensif | Medium | Sediakan toggle fallback cepat ke Groq Cloud API (Llama 3 / Qwen)

 |

---

# Milestones & Release Plan



* **Sprint 1:** Setup Project (Next.js/Vite + Tailwind), integrasi Insforge Auth & Database, JSON Parser & Canvas Image Stitcher.


* **Sprint 2:** UI CAT Simulation BKN, kalkulasi skor otomatis, dan modul Mistake Bank.


* **Sprint 3:** Modul Flashcards SKB Arsiparis, integrasi BYOK AI Assistant, dan deployment ke Vercel.


* **Production:** Peluncuran MVP personal LolosCAT.



---

# Acceptance Criteria Checklist



* [ ] Autentikasi dan sinkronisasi data ke Insforge berfungsi normal.


* [ ] JSON uploader sukses membaca soal teks, opsi, dan gambar.


* [ ] Canvas Stitcher berhasil menggabungkan gambar halaman terpotong.


* [ ] Simulasi CAT bekerja akurat dengan timer dan penilaian BKN.


* [ ] Mistake Bank otomatis mengoleksi soal salah dan menyediakan mode latihan remedial.


* [ ] Modul SKB Arsiparis Flashcards siap dipakai latihan hafalan.


* [ ] BYOK AI terhubung dengan Gemini / Groq API tanpa kendala.



---

# Revision History



| Version | Date | Author | Notes |
| --- | --- | --- | --- |
| 1.0.0 | 2026-08-18 | User & Fira | Draft inisial spesifikasi LolosCAT dengan integrasi Insforge

 |

---

# Approval



| Role | Name | Date |
| --- | --- | --- |
| Product Owner | User | 2026-08-18

 |
| AI Solution Architect | Fira | 2026-08-18

 |