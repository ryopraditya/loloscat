// Definisi Silabus & Struktur Bab/Sub-bab SKD & SKB Statistisi Ahli Pertama (BPS)

export interface SubChapter {
  id: string;
  code: string;
  name: string;
  category: 'TWK' | 'TIU' | 'TKP' | 'SKB';
  pageStart?: number;
  description: string;
  sampleQuestionPrompt?: string;
}

export interface Chapter {
  id: string;
  part: string;
  title: string;
  category: 'TWK' | 'TIU' | 'TKP' | 'SKB';
  description: string;
  subChapters: SubChapter[];
}

export const SANG_TUTOR_SYLLABUS: Chapter[] = [
  {
    id: 'twk-part',
    part: 'BAGIAN I',
    title: 'Ringkasan Materi & Soal TWK (Tes Wawasan Kebangsaan)',
    category: 'TWK',
    description: 'Penguasaan wawasan kebangsaan sesuai KepmenPANRB No. 674/2026: nasionalisme, integritas, bela negara, empat konsensus kebangsaan, dan bahasa Indonesia analitis.',
    subChapters: [
      {
        id: 'twk-integritas',
        code: 'I.A',
        name: 'Integritas',
        category: 'TWK',
        pageStart: 1,
        description: 'Kejujuran, etika birokrasi, antikorupsi, kepatuhan hukum, dan keteladanan moral ASN.',
        sampleQuestionPrompt: 'Buatkan contoh soal TWK Integritas standar BKN tentang dilema moral pejabat publik.',
      },
      {
        id: 'twk-nasionalisme',
        code: 'I.B',
        name: 'Nasionalisme',
        category: 'TWK',
        pageStart: 2,
        description: 'Cinta tanah air, sejarah pergerakan nasional, persatuan bangsa, dan menjaga keutuhan negara di era globalisasi.',
        sampleQuestionPrompt: 'Buatkan contoh soal TWK Nasionalisme tentang diplomasi kemerdekaan dan rasa persatuan.',
      },
      {
        id: 'twk-bela-negara',
        code: 'I.C',
        name: 'Bela Negara',
        category: 'TWK',
        pageStart: 3,
        description: 'Cinta tanah air, rela berkorban, sadar berbangsa bernegara, serta ketahanan terhadap ancaman militer dan nir-militer.',
        sampleQuestionPrompt: 'Buatkan contoh soal TWK Bela Negara penerapan ancaman siber dan kedaulatan informasi.',
      },
      {
        id: 'twk-empat-konsensus',
        code: 'I.D',
        name: 'Empat Konsensus Kebangsaan',
        category: 'TWK',
        pageStart: 4,
        description: 'Studi kasus & implementasi Pancasila, UUD NRI 1945 (amandemen & pasal strategis), NKRI, dan Bhinneka Tunggal Ika.',
        sampleQuestionPrompt: 'Buatkan contoh soal TWK Empat Konsensus Kebangsaan tentang penerapan sila Pancasila dan pasal UUD 1945.',
      },
      {
        id: 'twk-bahasa-indonesia',
        code: 'I.E',
        name: 'Bahasa Indonesia',
        category: 'TWK',
        pageStart: 8,
        description: 'Memahami, menggunakan, mengevaluasi, dan merefleksi informasi secara analitis serta kaidah EYD V, kalimat efektif, dan tata naskah dinas.',
        sampleQuestionPrompt: 'Buatkan contoh soal TWK Bahasa Indonesia tipe evaluasi & refleksi informasi serta kalimat efektif.',
      },
    ],
  },
  {
    id: 'tiu-part',
    part: 'BAGIAN II',
    title: 'Ringkasan Materi & Soal TIU (Tes Inteligensia Umum)',
    category: 'TIU',
    description: 'Kemampuan verbal (penalaran induktif, silogisme, analitis), numerik (termasuk perbandingan 2-3 data), dan figural (analogi, matriks, serial) sesuai CPNS 2026.',
    subChapters: [
      // Verbal
      {
        id: 'tiu-penalaran-induktif',
        code: 'II.A.1',
        name: 'Kemampuan Verbal: Penalaran Induktif',
        category: 'TIU',
        pageStart: 102,
        description: 'Menarik kesimpulan umum atau pola rasional paling valid dari kumpulan data, tren, atau premis khusus (pengganti Analogi Kata pada CPNS 2026).',
        sampleQuestionPrompt: 'Buatkan contoh soal TIU Penalaran Induktif standar CPNS 2026 dari beberapa fakta khusus.',
      },
      {
        id: 'tiu-silogisme',
        code: 'II.A.2',
        name: 'Kemampuan Verbal: Silogisme (Penarikan Kesimpulan)',
        category: 'TIU',
        pageStart: 109,
        description: 'Premis mayor, minor, modus ponens, modus tollens, silogisme disjungtif, dan kata kuantor (semua/beberapa).',
        sampleQuestionPrompt: 'Buatkan contoh soal TIU Silogisme logika kuantor (Semua vs Beberapa) yang menjebak.',
      },
      {
        id: 'tiu-penalaran-analitis',
        code: 'II.A.3',
        name: 'Kemampuan Verbal: Penalaran Analitis',
        category: 'TIU',
        pageStart: 119,
        description: 'Posisi urutan tempat duduk, jadwal kegiatan, perbandingan syarat, dan teka-teki logika posisi.',
        sampleQuestionPrompt: 'Buatkan contoh soal TIU Penalaran Analitis tentang urutan antrean dan jadwal dinas.',
      },
      // Numerik
      {
        id: 'tiu-deret-bilangan',
        code: 'II.B.1',
        name: 'Kemampuan Numerik: Deret Bilangan',
        category: 'TIU',
        pageStart: 134,
        description: 'Deret aritmatika, geometri, pola bertingkat, Fibonacci, deret larik ganda, dan deret huruf.',
        sampleQuestionPrompt: 'Buatkan contoh soal TIU Deret Bilangan bertingkat dua dan pola larik.',
      },
      {
        id: 'tiu-operasi-pecahan',
        code: 'II.B.2',
        name: 'Kemampuan Numerik: Berhitung, Pecahan & Aljabar',
        category: 'TIU',
        pageStart: 147,
        description: 'Operasi berhitung cepat, pecahan desimal, persen, aljabar sederhana, dan faktorisasi kuadrat.',
        sampleQuestionPrompt: 'Buatkan contoh soal TIU Berhitung Cepat Pecahan dan trik aljabar.',
      },
      {
        id: 'tiu-perbandingan-kuantitatif',
        code: 'II.B.3',
        name: 'Kemampuan Numerik: Perbandingan Kuantitatif (2 atau 3 Data)',
        category: 'TIU',
        pageStart: 164,
        description: 'Menentukan relasi 2 data (X vs Y) maupun perbandingan 3 kuantitas (P, Q, R) sesuai kisi-kisi CPNS 2026.',
        sampleQuestionPrompt: 'Buatkan contoh soal TIU Perbandingan Kuantitatif 3 data P, Q, dan R.',
      },
      {
        id: 'tiu-cerita-perbandingan',
        code: 'II.B.4',
        name: 'Kemampuan Numerik: Soal Cerita Perbandingan & Pekerja',
        category: 'TIU',
        pageStart: 177,
        description: 'Perbandingan senilai, berbalik nilai, kecepatan jarak waktu (papasan/susul), aritmatika sosial, dan efisiensi pekerja proyek gabungan.',
        sampleQuestionPrompt: 'Buatkan contoh soal TIU Perbandingan Berbalik Nilai pekerja berhenti di tengah jalan.',
      },
      {
        id: 'tiu-analisis-tabel',
        code: 'II.B.5',
        name: 'Kemampuan Numerik: Analisis Data Tabel & Grafik',
        category: 'TIU',
        pageStart: 190,
        description: 'Interpretasi data tabel statistik, persentase pertumbuhan kenaikan, dan membaca grafik kuantitatif.',
        sampleQuestionPrompt: 'Buatkan contoh soal TIU Analisis Data Tabel rekapitulasi data instansi pemerintah.',
      },
      // Figural
      {
        id: 'tiu-analogi-gambar',
        code: 'II.C.1',
        name: 'Kemampuan Figural: Analogi Gambar',
        category: 'TIU',
        pageStart: 199,
        description: 'Perubahan rotasi, pencerminan, pertambahan elemen, dan transformasi pola bentuk geometri antar pasangan gambar.',
        sampleQuestionPrompt: 'Jelaskan tips membaca pola rotasi 90 derajat dan inversi warna pada Figural Analogi.',
      },
      {
        id: 'tiu-penalaran-matriks',
        code: 'II.C.2',
        name: 'Kemampuan Figural: Penalaran Matriks',
        category: 'TIU',
        pageStart: 207,
        description: 'Membaca pola logis baris, kolom, dan diagonal pada matriks gambar 2x2 atau 3x3 (pengganti Ketidaksamaan Gambar pada CPNS 2026).',
        sampleQuestionPrompt: 'Jelaskan trik cepat memecahkan soal Figural Penalaran Matriks 3x3 BKN.',
      },
      {
        id: 'tiu-seri-gambar',
        code: 'II.C.3',
        name: 'Kemampuan Figural: Seri Gambar',
        category: 'TIU',
        pageStart: 214,
        description: 'Kelanjutan pergerakan pola berurutan, perputaran jarum jam, dan penambahan titik/garis.',
        sampleQuestionPrompt: 'Jelaskan cara mencari kelanjutan seri gambar bertahap pada figural CPNS 2026.',
      },
    ],
  },
  {
    id: 'tkp-part',
    part: 'BAGIAN III',
    title: 'Ringkasan Materi & Soal TKP (Tes Karakteristik Pribadi)',
    category: 'TKP',
    description: 'Penilaian perilaku, integritas, profesionalisme ASN, pelayanan publik, dan anti radikalisme (Skor 1-5).',
    subChapters: [
      {
        id: 'tkp-profesionalisme',
        code: 'III.A',
        name: 'Profesionalisme',
        category: 'TKP',
        pageStart: 226,
        description: 'Komitmen pada tugas, tanggung jawab, kedisiplinan kerja, dan pengembangan keahlian diri.',
        sampleQuestionPrompt: 'Buatkan contoh soal TKP Profesionalisme ASN dengan analisa opsi nilai 1 sampai 5.',
      },
      {
        id: 'tkp-pelayanan-publik',
        code: 'III.B',
        name: 'Pelayanan Publik',
        category: 'TKP',
        pageStart: 226,
        description: 'Keramahan, empati, kecepatan melayani masyarakat, transparansi, dan bebas gratifikasi/pungli.',
        sampleQuestionPrompt: 'Buatkan contoh soal TKP Pelayanan Publik situasi komplain warga dengan bedah skor 1-5.',
      },
      {
        id: 'tkp-jejaring-kerja',
        code: 'III.C',
        name: 'Jejaring Kerja (Networking & Kolaborasi)',
        category: 'TKP',
        pageStart: 227,
        description: 'Kerjasama tim lintas instansi, komunikasi efektif, membangun koneksi kemitraan, dan sharing knowledge.',
        sampleQuestionPrompt: 'Buatkan contoh soal TKP Jejaring Kerja menghadapi rekan kerja yang pasif.',
      },
      {
        id: 'tkp-sosial-budaya',
        code: 'III.D',
        name: 'Sosial Budaya',
        category: 'TKP',
        pageStart: 227,
        description: 'Toleransi keberagaman suku/agama, adaptasi lingkungan baru, dan keterbukaan multikultural.',
        sampleQuestionPrompt: 'Buatkan contoh soal TKP Sosial Budaya penempatan di daerah terpencil.',
      },
      {
        id: 'tkp-tik',
        code: 'III.E',
        name: 'Adaptasi terhadap Perkembangan TIK',
        category: 'TKP',
        pageStart: 227,
        description: 'Sikap adaptif, etis, kritis, dan produktif menghadapi transformasi digital, SPBE, kecerdasan buatan (AI), dan keamanan data ASN.',
        sampleQuestionPrompt: 'Buatkan contoh soal TKP Adaptasi TIK tentang transisi ke sistem digital baru dan keamanan data instansi.',
      },
      {
        id: 'tkp-anti-radikalisme',
        code: 'III.F',
        name: 'Anti Radikalisme',
        category: 'TKP',
        pageStart: 228,
        description: 'Sikap menolak intoleransi, moderasi beragama, deteksi dini narasi ekstremis, dan loyalitas pada NKRI.',
        sampleQuestionPrompt: 'Buatkan contoh soal TKP Anti Radikalisme di lingkungan kantor ASN.',
      },
    ],
  },
  {
    id: 'skb-part',
    part: 'BAGIAN KHUSUS',
    title: 'Materi & Soal SKB Statistisi Ahli Pertama (BPS) & Multi-Formasi',
    category: 'SKB',
    description: '6 Klaster SKB Statistisi Ahli Pertama BPS (Statistika Dasar, Sampling, Pengumpulan, Pengolahan, Analisis Data & Makro BPS, Diseminasi & UU No. 16/1997).',
    subChapters: [
      {
        id: 'skb-statistik-dasar',
        code: 'IV.A',
        name: 'Statistika Dasar & Probabilitas',
        category: 'SKB',
        description: 'Jenis data, skala pengukuran, ukuran pemusatan & penyebaran, peluang, serta distribusi probabilitas (Normal, Binomial, Poisson).',
        sampleQuestionPrompt: 'Buatkan contoh soal SKB Statistisi BPS tentang distribusi probabilitas dan perhitungan skor Z.',
      },
      {
        id: 'skb-persiapan-statistik',
        code: 'IV.B',
        name: 'Persiapan Statistik & Teknik Sampling',
        category: 'SKB',
        description: 'Desain survei, kerangka sampel, SRS, Stratified, Cluster, Systematic, PPS, dan design effect (deff).',
        sampleQuestionPrompt: 'Buatkan contoh soal SKB Statistisi BPS tentang Stratified vs Cluster Sampling dan interval sistematis.',
      },
      {
        id: 'skb-pengumpulan-data',
        code: 'IV.C',
        name: 'Pengumpulan Data (Sensus & Survei)',
        category: 'SKB',
        description: 'Sensus vs Survei vs Kompilasi Produk Administrasi, CAPI/PAPI, non-sampling error, dan pengawasan lapangan (spot check).',
        sampleQuestionPrompt: 'Buatkan contoh soal SKB Statistisi BPS tentang perbedaan sampling error dan non-sampling error.',
      },
      {
        id: 'skb-pengolahan-data',
        code: 'IV.D',
        name: 'Pengolahan & Validasi Data',
        category: 'SKB',
        description: 'Editing, coding (KBLI/KBJI), data entry, consistency check, imputasi data, dan penimbang (design weight).',
        sampleQuestionPrompt: 'Buatkan contoh soal SKB Statistisi BPS tentang imputasi data dan penghitungan design weight.',
      },
      {
        id: 'skb-analisis-data',
        code: 'IV.E',
        name: 'Analisis Data & Indikator Makro BPS',
        category: 'SKB',
        description: 'Uji hipotesis, regresi & korelasi, ANOVA, Chi-Square, IHK/inflasi, PDRB, kemiskinan, dan ketenagakerjaan (TPT/TPAK).',
        sampleQuestionPrompt: 'Buatkan contoh soal SKB Statistisi BPS tentang interpretasi p-value, regresi, atau laju inflasi IHK.',
      },
      {
        id: 'skb-diseminasi-regulasi',
        code: 'IV.F',
        name: 'Diseminasi & UU No. 16 Tahun 1997',
        category: 'SKB',
        description: 'Penyajian tabel/grafik, metadata statistik, Sistem Statistik Nasional (SSN), rekomendasi kegiatan statistik, dan kerahasiaan responden.',
        sampleQuestionPrompt: 'Buatkan contoh soal SKB Statistisi BPS tentang pembagian statistik dasar, sektoral, dan khusus dalam UU No. 16/1997.',
      },
    ],
  },
];

export function getAllSubChapters(): SubChapter[] {
  return SANG_TUTOR_SYLLABUS.flatMap((chapter) => chapter.subChapters);
}

export function findSubChapterById(id: string): SubChapter | undefined {
  return getAllSubChapters().find((sc) => sc.id === id);
}

export function findSubChaptersByCategory(category: string): SubChapter[] {
  return getAllSubChapters().filter((sc) => sc.category === category);
}

export function getSubChapterTemplateData(sub?: SubChapter) {
  const subName = sub?.name || 'Deret Bilangan';
  const subCode = sub?.code || 'II.B.1';
  const subCat = sub?.category || 'TIU';

  if (subCat === 'TKP') {
    return [
      {
        question_number: 1,
        category: 'TKP',
        subtopic: subName,
        text: `Contoh soal latihan ${subName} (${subCode}) dari buku Sang Tutor:\n\nKetika Anda bertugas melayani masyarakat, terjadi antrean panjang akibat gangguan sistem jaringan komputer selama 15 menit. Sebagian warga mulai menunjukkan kekesalan. Sikap dan tindakan Anda adalah...`,
        options: [
          { key: 'A', text: 'Menjelaskan kendala teknis secara sopan, membagikan nomor antrean manual, dan segera berkoordinasi dengan tim IT.', score: 5 },
          { key: 'B', text: 'Meminta masyarakat bersabar tanpa memberikan kepastian perkiraan waktu perbaikan.', score: 3 },
          { key: 'C', text: 'Menutup loket sementara waktu hingga teknisi selesai memperbaiki jaringan.', score: 1 },
          { key: 'D', text: 'Mempersilakan warga yang memiliki urusan mendesak untuk meninggalkan berkas.', score: 4 },
          { key: 'E', text: 'Menyalahkan tim IT di depan masyarakat agar warga tidak memarahi petugas loket.', score: 1 },
        ],
        correct_answer: 'A',
        discussion_text: `Pembahasan soal ${subName}:\nOpsi A berbobot skor 5 (maksimal) karena menunjukkan orientasi pelayanan publik prima, inisiatif solusi taktis (antrean manual), dan transparansi komunikasi yang menenangkan warga.`,
        tags: ['Sang Tutor', subName, subCode],
        image_url: null,
        discussion_image_url: null,
      },
    ];
  } else if (subCat === 'TIU') {
    return [
      {
        question_number: 1,
        category: 'TIU',
        subtopic: subName,
        text: `Contoh soal latihan ${subName} (${subCode}) dari buku Sang Tutor:\n\nTentukan nilai kelanjutan dari deret bilangan berikut:\n\n3, 6, 11, 18, 27, ...`,
        options: [
          { key: 'A', text: '36', score: 0 },
          { key: 'B', text: '38', score: 5 },
          { key: 'C', text: '40', score: 0 },
          { key: 'D', text: '42', score: 0 },
          { key: 'E', text: '44', score: 0 },
        ],
        correct_answer: 'B',
        discussion_text: `Pembahasan ${subName}:\nPola selisih bertingkat dua:\n+3, +5, +7, +9, maka selisih berikutnya adalah +11.\n27 + 11 = 38.\nJawaban yang benar adalah B.`,
        tags: ['Sang Tutor', subName, subCode],
        image_url: null,
        discussion_image_url: null,
      },
    ];
  } else if (subCat === 'TWK') {
    return [
      {
        question_number: 1,
        category: 'TWK',
        subtopic: subName,
        text: `Contoh soal latihan ${subName} (${subCode}) dari buku Sang Tutor:\n\nPengamalan nilai-nilai ${subName} dalam pelaksanaan tugas kedinasan aparatur sipil negara tercermin pada...`,
        options: [
          { key: 'A', text: 'Menolak segala bentuk gratifikasi dan menaati kode etik profesi tanpa kompromi', score: 5 },
          { key: 'B', text: 'Menerima bingkisan hari raya karena dianggap wajar antar rekan kerja', score: 0 },
          { key: 'C', text: 'Menyelesaikan tugas hanya jika diperhatikan oleh atasan langsung', score: 0 },
          { key: 'D', text: 'Mengutamakan pelayanan kepada keluarga terlebih dahulu daripada masyarakat umum', score: 0 },
          { key: 'E', text: 'Menggunakan fasilitas kantor untuk kepentingan pribadi secara diam-diam', score: 0 },
        ],
        correct_answer: 'A',
        discussion_text: `Pembahasan ${subName}:\nOpsi A merupakan perwujudan sikap ${subName} yang mencerminkan komitmen pada integritas dan antikorupsi sesuai PermenPAN-RB & Kode Etik ASN.`,
        tags: ['Sang Tutor', subName, subCode],
        image_url: null,
        discussion_image_url: null,
      },
    ];
  } else {
    // SKB Statistisi Ahli Pertama (BPS) / Multi-Formasi
    return [
      {
        question_number: 1,
        category: 'SKB',
        subtopic: subName,
        text: `Contoh soal latihan ${subName} (${subCode}):\n\nBerdasarkan UU No. 16 Tahun 1997 tentang Statistik, jenis statistik yang diselenggarakan oleh Badan Pusat Statistik (BPS) dan pemanfaatannya bersifat luas bagi pemerintah serta masyarakat adalah...`,
        options: [
          { key: 'A', text: 'Statistik Dasar', score: 5 },
          { key: 'B', text: 'Statistik Sektoral', score: 0 },
          { key: 'C', text: 'Statistik Khusus', score: 0 },
          { key: 'D', text: 'Statistik Administratif', score: 0 },
          { key: 'E', text: 'Statistik Komersial', score: 0 },
        ],
        correct_answer: 'A',
        discussion_text: `Pembahasan ${subName}:\nUU No. 16 Tahun 1997 membagi statistik menjadi Statistik Dasar (diselenggarakan BPS), Statistik Sektoral (instansi pemerintah), dan Statistik Khusus (lembaga/perorangan masyarakat).`,
        tags: ['SKB Statistisi BPS', subName, subCode],
        image_url: null,
        discussion_image_url: null,
      },
    ];
  }
}
