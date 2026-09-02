# RANGKUMAN KEPUTUSAN DESAIN & ADAPTASI VISUAL — LOLOSCAT
> **Dokumen Penjelasan Rationale & Design Tradeoffs**  
> **Pendamping Resmi:** `docs/DESIGN.md`

---

## 1. Ringkasan Arah Desain Utama: "Academic Precision · High Focus"

LolosCAT bukan aplikasi game kasual, melainkan platform persiapan ujian seleksi Aparatur Sipil Negara (CPNS & PPPK) dengan taruhan masa depan karier peserta (*high-stakes environment*). Oleh karena itu, arah desain yang diputuskan adalah perpaduan antara **kejelasan fisik taktil (tactile clarity)** dan **ketenangan akademis (academic precision)**.

---

## 2. 5 Hal dari MariMain Reference yang Diadaptasi & Diterima

1. **Tactile Physical Button Feel (Solid Offset Shadow Halus):**
   - *Adaptasi:* Mengadopsi prinsip tombol fisik dengan border tegas dan solid offset shadow `2px` (`box-shadow: 0 2px 0 0 #0F172A;`) serta efek tekan `transform: translateY(1px)`.
   - *Alasan:* Memberikan rasa kepastian (*affordance*) tinggi saat peserta menekan tombol opsi ujian atau memulai simulasi.
2. **Warm Off-White Canvas (`#F8F9FA`) untuk Kenyamanan Mata:**
   - *Adaptasi:* Menggunakan warna latar putih-hangat kertas (*paper off-white*) pada mode terang dan arang studi (*charcoal* `#0F1115`) pada mode malam.
   - *Alasan:* Menghindarkan peserta dari kelelahan mata (*eye fatigue*) saat belajar membaca soal-soal panjang selama 2–4 jam berturut-turut.
3. **Direct Keyboard Shortcuts (Navigasi Penuh Tanpa Mouse):**
   - *Adaptasi:* Tombol `A–E` / `1–5` untuk opsi, `ArrowRight`/`N` untuk nomor berikutnya, `R` untuk ragu-ragu, dan `Spacebar` untuk flip flashcard.
   - *Alasan:* Menyerupai operasional keyboard pada ujian CAT BKN sesungguhnya dan mempercepat ritme belajar.
4. **High-Contrast Typography & KaTeX Engine:**
   - *Adaptasi:* Pemisahan font heading tajam (`IBM Plex Sans`), font body jernih (`DM Sans`), font data monospace (`JetBrains Mono`), dan render formula matematika terisolasi via KaTeX.
   - *Alasan:* Memastikan teks pasal perundang-undangan dan rumus pecahan aljabar terbaca dengan presisi tanpa distorsi.
5. **No-Dead-End & Meaningful Empty States:**
   - *Adaptasi:* Setiap tampilan kosong (cth: Mistake Bank bersih, belum ada riwayat) wajib menyediakan panduan ramah dan tombol aksi 1-klik menuju modul berikutnya.

---

## 3. 5 Hal dari MariMain Reference yang Sengaja Ditolak

1. **Estetika Game Warna-Warni Kartun (Coral, Mustard, Multi-Team Palettes):**
   - *Ditolak Karena:* Terlalu santai dan kekanak-kanakan untuk platform persiapan ujian pegawai negeri sipil.
   - *Pengganti:* Skema warna monokromatik berwibawa (*Slate 900 / Paper White*) dengan aksen tunggal *Academic Teal*.
2. **Font Display Komik Bulat ("Baloo 2"):**
   - *Ditolak Karena:* Memberi kesan aplikasi kuis anak sekolah dasar.
   - *Pengganti:* `IBM Plex Sans` (Semibold/Bold, tracking tight) yang berwibawa dan terpercaya.
3. **Efek Suara Audio Web Synthesizer & Konfeti Perayaan:**
   - *Ditolak Karena:* Mengganggu konsentrasi dan merusak sterilitas simulasi ujian negara.
   - *Pengganti:* Umpan balik visual langsung (*zero audio distraction*).
4. **Radius Sudut Raksasa 24px–28px (*Tactile Hero*):**
   - *Ditolak Karena:* Memakan ruang layout (*viewport waste*) dan membuat card terlihat seperti gelembung mainan.
   - *Pengganti:* Radius proporsional terstandarisasi (`6px`, `10px`, `14px`).
5. **Mekanik Mystery Box & Gamifikasi Acak di Alur Belajar Utama:**
   - *Ditolak Karena:* Peserta membutuhkan akurasi data analitis nyata, bukan kejutan acak (*gimmick*). Fitur interaktif 1v1 dibatasi secara eksklusif hanya di halaman Duel Arena.

---

## 4. 10 Keputusan Desain Paling Krusial LolosCAT

1. **Eliminasi "Card-Soup Syndrome":** Mengganti kotak border bersarang di Dashboard dengan tata letak *whitespace-driven* dan baris pemisah tipis (*hairline dividers*).
2. **Pembersihan Badge Bertumpuk:** Menghilangkan tumpukan 4 badge kecil berderet pada satu kartu; metadata disajikan sebagai teks bersih satu baris.
3. **Penyembunyian Jargon Algoritma Internal:** Istilah teknis seperti *"Deterministic Ranking"*, *"Jaccard"*, dan *"PostgreSQL Active"* dihapus dari antarmuka publik peserta.
4. **Mobile Bottom-Sheet untuk Filter Mistake Bank:** Menggantikan 4 baris dropdown statis di mobile dengan 1 tombol filter ringkas yang memicu modal *bottom-sheet*.
5. **Aturan "SATU Primary CTA per View":** Setiap layar hanya memiliki 1 tombol dengan gaya solid primary utama agar tidak membingungkan pengguna.
6. **Prioritas Hierarki Navigasi Baru:** Menempatkan modul *Latihan Silabus Sang Tutor* di atas *Duel Arena* pada sidebar utama.
7. **Sterilitas Absolut Mode Ujian CAT:** Menghilangkan seluruh transisi lambat, animasi bergerak, atau dekorasi selama sesi pengerjaan 110 butir soal simulasi.
8. **Transparansi Kesiapan (Readiness Engine 2.0):** Indikator kesiapan wajib menampilkan tingkat kepastian bukti (*Evidence Confidence: Strong/Moderate/Limited*) dan penafian resmi tanpa janji kelulusan palsu.
9. **Standarisasi Ikon Semantik Tunggal:** Menghentikan pemakaian ikon otak (`psychology`) di 5 tempat berbeda; setiap modul memiliki ikon fungsional unik.
10. **Touch-Target Minimum 44x44px di Seluruh Layar:** Memastikan tombol navigasi, opsi jawaban, dan checkbox mudah ditekan di smartphone.

---

## 5. Tradeoffs & Prinsip yang Tidak Boleh Dilanggar (Non-Negotiables)

### Tradeoffs yang Diterima:
- **Kepadatan Informasi vs Spasi:** Memilih kepadatan data medium-high terstruktur untuk menampilkan statistik subtes TWK/TIU/TKP secara lengkap, daripada layout minimalis kosong yang menyembunyikan data esensial.
- **Sterilitas vs Dekorasi:** Mengorbankan elemen grafis dekoratif pada mode ujian demi menghadirkan simulasi CAT BKN yang 100% presisi.

### Non-Negotiables (Aturan Mutlak):
- ❌ **Jangan pernah mengubah logika kalkulasi skor CAT resmi BKN.**
- ❌ **Jangan pernah mengekspos kunci jawaban sebelum sesi ujian selesai.**
- ❌ **Jangan pernah membuat tombol aksi utama tersembunyi di bawah scroll panjang pada mobile.**
- ❌ **Jangan pernah memasukkan animasi dengan durasi $>200\text{ms}$ yang memperlambat interaksi pengguna.**
- ❌ **Jangan pernah merusak kompatibilitas offline LocalStorage saat menerapkan design system baru.**

---
*Dokumen ini disahkan sebagai dasar pertimbangan arsitektur visual untuk tahap implementasi Total Redesign LolosCAT.*
