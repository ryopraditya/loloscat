# Blueprint Web App Tryout CPNS BPS 2026 (SKD & SKB Statistisi Ahli Pertama)

Dokumen ini adalah spesifikasi teknis dan fungsional untuk membangun aplikasi web Tryout CAT CPNS BPS 2026 secara mandiri. Dirancang agar mudah dieksekusi oleh AI Coding Agent dan mendukung *bank soal modular* untuk *generate* paket tryout secara acak (*randomized*).

---

## 1. Tujuan & Konsep Utama
* **Target Ujian:** CPNS Badan Pusat Statistik (BPS) 2026 — Formasi **Statistisi Ahli Pertama**.
* **Mekanisme Bank Soal:** Soal disimpan per **sub-materi** dalam format JSON terstandar. Pengguna dapat menambahkan ratusan/ribuan soal hasil ekstraksi foto buku menggunakan AI, lalu aplikasi akan merakit paket tryout baru secara acak (*random*) dengan proporsi yang sesuai standar CAT BKN.
* **Dukungan Matematika:** Wajib mendukung rendering rumus matematika/statistika menggunakan **LaTeX** (KaTeX/MathJax).

---

## 2. Rekomendasi Tech Stack (AI-Agent Friendly)
* **Frontend Framework:** Next.js (App Router) atau React (Vite) + TypeScript.
* **Styling:** Tailwind CSS + Lucide React (ikon).
* **Math Rendering:** `react-katex` atau `katex` (untuk merender rumus seperti $\bar{x}$, $\sigma^2$, $\chi^2$, dll).
* **Charts / Analytics:** Recharts atau Chart.js (untuk grafik kelemahan per sub-materi).
* **Storage / Database:**
  * *Fase 1 (Cepat & Lokal):* File JSON lokal (`src/data/questions/`) + `localStorage` untuk menyimpan riwayat nilai & progres latihan.
  * *Fase 2 (Opsional/Cloud):* Supabase (PostgreSQL) atau SQLite (Prisma) jika ingin sinkronisasi antar perangkat (HP & Laptop).

---

## 3. Aturan Ujian & Sistem Penilaian (CAT BKN Engine)

### A. Mode Tryout SKD (Seleksi Kompetensi Dasar)
* **Total Soal:** 110 soal | **Durasi:** 100 menit.
* **Komposisi & Penilaian:**
  1. **TWK (Tes Wawasan Kebangsaan):** 30 soal | Benar `+5`, Salah/Kosong `0` | *Passing Grade:* **65**.
  2. **TIU (Tes Intelegensi Umum):** 35 soal | Benar `+5`, Salah/Kosong `0` | *Passing Grade:* **80**.
  3. **TKP (Tes Karakteristik Pribadi):** 45 soal | Skala poin `1–5` per opsi, Kosong `0` | *Passing Grade:* **166**.
* **Status Lulus SKD:** Wajib memenuhi *passing grade* di **ketiga** sub-tes sekaligus.

### B. Mode Tryout SKB (Statistisi Ahli Pertama)
* **Total Soal:** 100 soal | **Durasi:** 90 menit.
* **Penilaian:** Pilihan ganda A–E | Benar `+5`, Salah/Kosong `0` | Skor maksimal: **500**.
* **Bobot Nilai Akhir (Simulasi):** $40\% \text{ SKD} + 60\% \text{ SKB}$.

---

## 4. Taksonomi & Tagging Sub-Materi (Wajib untuk Randomizer & Analitik)

Setiap soal di bank soal **wajib** memiliki `category` dan `sub_topic` agar sistem bisa men-generate paket acak yang seimbang dan memetakan kelemahan pengguna.

### A. Tagging SKD
* `TWK`: `nasionalisme`, `integritas`, `bela_negara`, `pilar_negara`, `bahasa_negara`
* `TIU`: `verbal_analogi`, `verbal_silogisme`, `verbal_analitis`, `numerik_berhitung`, `numerik_deret`, `numerik_perbandingan`, `numerik_soal_cerita`, `figural`
* `TKP`: `pelayanan_publik`, `jejaring_kerja`, `sosial_budaya`, `tik`, `profesionalisme`, `anti_radikalisme`

### B. Tagging SKB Statistisi Ahli Pertama (6 Klaster Utama)
1. `statistik_dasar`: Jenis data, skala pengukuran, ukuran pemusatan & penyebaran, peluang, distribusi probabilitas (Normal, Binomial, Poisson).
2. `persiapan_statistik`: Desain survei, teknik *sampling* (SRS, Stratified, Cluster, Systematic), penyusunan kuesioner.
3. `pengumpulan_data`: Sensus vs Survei vs Kompilasi Produk Administrasi, teknik wawancara, pengawasan lapangan.
4. `pengolahan_data`: *Editing*, *coding*, *data entry*, *validating*, tabulasi data.
5. `analisis_data`: Statistik deskriptif & inferensia, uji hipotesis ($t$-test, ANOVA, Chi-Square), regresi & korelasi, angka indeks (IHK/inflasi), indikator makro BPS (PDRB, kemiskinan, TPT/ketenagakerjaan).
6. `diseminasi_regulasi`: Penyajian tabel/grafik, metadata statistik, Sistem Statistik Nasional (SSN), UU No. 16 Tahun 1997 tentang Statistik.

---

## 5. Fitur Utama Aplikasi

1. **Dashboard Utama:**
   * Ringkasan progres belajar, rata-rata skor SKD & SKB, dan grafik kelemahan per `sub_topic`.
   * Tombol cepat: *Mulai Tryout Acak (SKD)*, *Mulai Tryout Acak (SKB)*, *Mode Drill Per Bab*.
2. **Random Tryout Generator:**
   * Mengambil soal secara acak dari Master Bank Soal sesuai kuota masing-masing kategori/sub-materi.
   * Memprioritaskan soal yang **belum pernah dijawab** atau **pernah dijawab salah** (opsional toggle).
   * Mengacak urutan soal dan (opsional) mengacak urutan opsi jawaban.
3. **Antarmuka Ujian (Mirip CAT BKN):**
   * *Countdown timer* di pojok kanan atas (auto-submit saat waktu habis).
   * Panel navigasi nomor soal di sebelah kanan dengan indikator warna:
     * **Hijau:** Sudah dijawab.
     * **Merah/Abu:** Belum dijawab.
     * **Kuning:** Ragu-ragu (*Flagged*).
   * Tombol *Simpan & Lanjutkan*, *Lewati*, dan *Selesai Ujian*.
4. **Mode Drill Cepat (Latihan Per Sub-Materi):**
   * Pengguna bisa memilih 1 atau lebih `sub_topic` tertentu (misal khusus `analisis_data` atau `diseminasi_regulasi`) dengan jumlah soal bebas (10/20/30 soal).
   * Tanpa timer ketat, langsung menampilkan kunci jawaban dan pembahasan lengkap setelah memilih jawaban.
5. **Halaman Pembahasan & Analitik Pasca-Ujian:**
   * Skor total, rincian skor per kategori, status *Passing Grade* (untuk SKD).
   * Grafik akurasi per `sub_topic` untuk melihat bab mana yang paling lemah.
   * Filter pembahasan: *Semua Soal*, *Hanya yang Salah*, *Hanya yang Ragu-ragu*.
6. **Admin / Import Bank Soal (JSON Uploader):**
   * Fitur sederhana untuk *upload* atau *paste* file `.json` baru hasil generate AI dari foto buku, lengkap dengan validasi skema otomatis.

---

## 6. Skema JSON Bank Soal (Standar Aset)

Gunakan struktur ini untuk semua file bank soal (misal: `skb_analisis_data.json`, `skd_tiu.json`):

```json
{
  "exam_type": "SKB_STATISTISI",
  "category": "SKB",
  "sub_topic": "analisis_data",
  "questions": [
    {
      "id": "skb-anl-001",
      "question": "Jika nilai rata-rata dari 5 data adalah 12 dan simpangan bakunya adalah 2, maka varians ($s^2$) dari data tersebut adalah...",
      "image_url": null,
      "options": [
        { "key": "A", "text": "2", "score": 0 },
        { "key": "B", "text": "4", "score": 5 },
        { "key": "C", "text": "6", "score": 0 },
        { "key": "D", "text": "12", "score": 0 },
        { "key": "E", "text": "144", "score": 0 }
      ],
      "correct_answer": "B",
      "explanation": "Varians adalah kuadrat dari simpangan baku. Karena $s = 2$, maka $s^2 = 2^2 = 4$.",
      "difficulty": "easy"
    }
  ]
}
```
> **Catatan untuk TKP:** Pada soal TKP, `correct_answer` diisi opsi dengan skor `5`, sedangkan setiap objek di dalam `options` memiliki nilai `score` masing-masing antara `1` sampai `5`.

---

## 7. Prompt Template (Konversi Foto Buku ke JSON)

Gunakan prompt ini saat mengunggah foto halaman buku CPNS ke AI (Gemini/ChatGPT/Claude) untuk memproduksi aset bank soal secara massal:

```text
Ekstrak semua soal, pilihan jawaban, kunci jawaban, dan pembahasan dari foto halaman buku ini ke dalam format JSON yang valid.

Aturan ketat:
1. Gunakan struktur JSON persis seperti skema berikut:
   { "id": "prefix-001", "question": "...", "image_url": null, "options": [{"key": "A", "text": "...", "score": 0}, ...], "correct_answer": "A", "explanation": "...", "difficulty": "medium" }
2. Untuk soal TWK, TIU, dan SKB: beri "score": 5 pada jawaban benar, dan "score": 0 pada jawaban salah.
3. Untuk soal TKP: beri "score" 1 sampai 5 sesuai bobot di buku.
4. Semua rumus matematika/statistika WAJIB ditulis dalam format LaTeX inline menggunakan tanda dolar ($...$), contoh: $\bar{x}$, $\chi^2$, $\frac{a}{b}$.
5. Jika di buku tidak ada pembahasan, buatkan pembahasan yang ringkas, akurat, dan mudah dipahami.
6. Selain menyalin soal dari buku, buatkan juga 2 soal variasi baru (dengan angka/kasus berbeda) untuk setiap soal yang ada agar bank soal lebih kaya.
7. Output HANYA berupa kode JSON murni tanpa teks pengantar.
```

---

## 8. Roadmap Eksekusi untuk AI Coding Agent

Berikan instruksi bertahap berikut kepada AI agent saat membangun aplikasi:
1. **Tahap 1 (Setup & UI Core):** Inisialisasi project React/Next.js + Tailwind CSS + KaTeX. Buat halaman Dashboard, halaman Ujian (CAT interface dengan timer & panel nomor), dan halaman Hasil/Pembahasan.
2. **Tahap 2 (Engine & Randomizer):** Implementasikan logika *random question picker* berdasarkan `exam_type`, `category`, dan `sub_topic`, serta logika perhitungan skor SKD (termasuk *passing grade*) dan SKB.
3. **Tahap 3 (Seeding & Import):** Masukkan 10–20 soal *dummy* terlebih dahulu untuk mengetes tampilan rumus LaTeX, timer, dan grafik analitik. Tambahkan fitur *Import JSON* agar pengguna bisa langsung memasukkan file soal hasil foto buku.
4. **Tahap 4 (Drill Mode & History):** Tambahkan mode latihan per sub-materi dan simpan riwayat skor di `localStorage` (atau database).