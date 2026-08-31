-- Seed Data for LolosCAT InsForge Database

-- 1. Insert Question Package
INSERT INTO public.question_packages (
    id,
    title,
    category,
    description,
    total_questions,
    time_limit_minutes,
    passing_grade_twk,
    passing_grade_tiu,
    passing_grade_tkp,
    is_public
) VALUES (
    '22222222-2222-2222-2222-222222222222',
    'Simulasi SKD CPNS 2024 - Paket 1 (Standar BKN)',
    'SKD',
    'Paket simulasi lengkap 110 butir soal: TWK (1-30), TIU (31-65), dan TKP (66-110) berstandar CAT BKN.',
    110,
    110,
    65,
    80,
    166,
    true
) ON CONFLICT (id) DO NOTHING;

-- 2. Insert Questions
INSERT INTO public.questions (
    id,
    package_id,
    question_number,
    category,
    subtopic,
    text,
    options,
    correct_answer,
    discussion_text,
    tags
) VALUES 
(
    '33333333-3333-3333-3333-333333333331',
    '22222222-2222-2222-2222-222222222222',
    1,
    'TWK',
    'Pancasila & UUD 1945',
    'Perhatikan pernyataan berikut mengenai kedudukan Pancasila sebagai sumber dari segala sumber hukum negara:\n\n1. Semua peraturan perundang-undangan harus bersumber dan tidak boleh bertentangan dengan Pancasila.\n2. Pancasila menjadi dasar yuridis formal yang langsung mengikat tanpa perlu dijabarkan dalam undang-undang.\n3. Nilai-nilai Pancasila dijabarkan dalam UUD NRI Tahun 1945, Ketetapan MPR, dan undang-undang lainnya.\n4. Pancasila hanya berfungsi sebagai pedoman moral bagi penyelenggara negara, bukan pedoman hukum tertulis.\n\nBerdasarkan pernyataan di atas, manakah yang paling tepat mencerminkan implementasi kedudukan Pancasila menurut UU No. 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan?',
    '[{"key": "A", "text": "1 dan 2", "score": 0}, {"key": "B", "text": "1 dan 3", "score": 5}, {"key": "C", "text": "2 dan 4", "score": 0}, {"key": "D", "text": "3 dan 4", "score": 0}, {"key": "E", "text": "1, 3, dan 4", "score": 0}]'::jsonb,
    'B',
    'Menurut Pasal 2 UU No. 12 Tahun 2011, Pancasila merupakan sumber segala sumber hukum negara. Penempatan Pancasila sebagai sumber dari segala sumber hukum negara adalah sesuai dengan Pembukaan UUD NRI Tahun 1945. Oleh karena itu, setiap materi muatan peraturan perundang-undangan tidak boleh bertentangan dengan nilai-nilai Pancasila (Pernyataan 1) dan dijabarkan ke dalam UUD 1945 serta peraturan perundang-undangan turunannya (Pernyataan 3).',
    ARRAY['Pancasila', 'UU 12/2011', 'Tata Urutan Peraturan']
),
(
    '33333333-3333-3333-3333-333333333332',
    '22222222-2222-2222-2222-222222222222',
    2,
    'TWK',
    'UUD 1945',
    'Dalam sistem ketatanegaraan Indonesia pasca amandemen UUD 1945, Mahkamah Konstitusi (MK) memiliki kewenangan menguji undang-undang terhadap UUD. Jika suatu norma undang-undang dibatalkan oleh MK, maka sifat putusan tersebut adalah...',
    '[{"key": "A", "text": "Erga omnes dan mengikat sejak diucapkan dalam sidang terbuka untuk umum", "score": 5}, {"key": "B", "text": "Inter partes dan hanya berlaku bagi para pemohon", "score": 0}, {"key": "C", "text": "Berlaku surut (retroaktif) sejak undang-undang tersebut diundangkan", "score": 0}, {"key": "D", "text": "Memerlukan persetujuan DPR dan Presiden sebelum berkekuatan hukum", "score": 0}, {"key": "E", "text": "Dapat diajukan upaya banding ke Mahkamah Agung", "score": 0}]'::jsonb,
    'A',
    'Putusan Mahkamah Konstitusi bersifat final and binding serta memiliki kekuatan mengikat umum (erga omnes), yang berlaku sejak selesai diucapkan dalam sidang pleno terbuka untuk umum (Pasal 47 UU MK).',
    ARRAY['Mahkamah Konstitusi', 'Hukum Tata Negara']
),
(
    '33333333-3333-3333-3333-333333333333',
    '22222222-2222-2222-2222-222222222222',
    31,
    'TIU',
    'Deret Angka & Numerik',
    'Tentukan angka berikutnya dalam barisan deret berikut:\n\n3, 5, 9, 17, 33, 65, ...',
    '[{"key": "A", "text": "127", "score": 0}, {"key": "B", "text": "129", "score": 5}, {"key": "C", "text": "131", "score": 0}, {"key": "D", "text": "133", "score": 0}, {"key": "E", "text": "135", "score": 0}]'::jsonb,
    'B',
    'Pola selisih: +2, +4, +8, +16, +32, maka selisih berikutnya adalah +64. Angka berikutnya: 65 + 64 = 129.',
    ARRAY['Deret Angka', 'Kemampuan Numerik']
),
(
    '33333333-3333-3333-3333-333333333334',
    '22222222-2222-2222-2222-222222222222',
    66,
    'TKP',
    'Pelayanan Publik & Integritas',
    'Anda bertugas di unit kearsipan instansi pemerintah. Seorang pimpinan dari unit kerja lain meminta dokumen berkas rahasia tanpa membawa surat izin atau memo resmi dari atasan berwenang dengan alasan sangat mendesak untuk rapat koordinasi kabinet 15 menit lagi. Sikap Anda adalah...',
    '[{"key": "A", "text": "Menolak mentah-mentah dan meminta pejabat tersebut kembali setelah melengkapi administrasi surat izin.", "score": 3}, {"key": "B", "text": "Langsung menyerahkan dokumen tersebut karena pimpinan tersebut adalah pejabat senior yang Anda hormati.", "score": 1}, {"key": "C", "text": "Menghubungi atasan langsung Anda untuk meminta izin darurat secara lisan sambil segera mempersiapkan format tanda terima peminjaman sementara.", "score": 5}, {"key": "D", "text": "Menyerahkan salinan dokumen saja tanpa menyerahkan dokumen asli untuk menjaga keamanan.", "score": 2}, {"key": "E", "text": "Meminta rekan kerja lain yang memutuskan agar Anda tidak memikul tanggung jawab jika terjadi masalah.", "score": 1}]'::jsonb,
    'C',
    'Opsi C berbobot nilai 5 karena menunjukkan integritas pada SOP kerahasiaan arsip, responsif terhadap situasi darurat kedinasan, berkonsultasi secara hierarkis, dan tetap menjaga akuntabilitas administratif.',
    ARRAY['Integritas', 'Pelayanan Publik', 'SOP Kearsipan']
)
ON CONFLICT (id) DO NOTHING;

-- 3. Insert Flashcard Decks
INSERT INTO public.flashcard_decks (
    id,
    title,
    description,
    regulation_ref,
    total_cards,
    mastery_percentage
) VALUES (
    '44444444-4444-4444-4444-444444444441',
    'UU No. 43 Tahun 2009 (Undang-Undang Kearsipan)',
    'Ketentuan umum, azas, tujuan, hak kewajiban, penciptaan, penggunaan, pemeliharaan, penyusutan, dan sanksi pidana kearsipan.',
    'UU No. 43/2009',
    24,
    72.00
) ON CONFLICT (id) DO NOTHING;

-- 4. Insert Flashcards
INSERT INTO public.flashcards (
    id,
    deck_id,
    front_text,
    back_text,
    explanation,
    category,
    mastery_level,
    interval_days,
    ease_factor,
    repetitions
) VALUES 
(
    '55555555-5555-5555-5555-555555555551',
    '44444444-4444-4444-4444-444444444441',
    'Apa definisi "Arsip Dinamis" menurut Pasal 1 angka 3 UU No. 43 Tahun 2009?',
    'Arsip yang digunakan secara langsung dalam kegiatan pencipta arsip dan disimpan selama jangka waktu tertentu.',
    'Arsip dinamis meliputi arsip aktif, arsip inaktif, dan arsip vital.',
    'Ketentuan Umum',
    4,
    6,
    2.50,
    4
),
(
    '55555555-5555-5555-5555-555555555552',
    '44444444-4444-4444-4444-444444444441',
    'Apa perbedaan mendasar antara Arsip Statis dan Arsip Dinamis?',
    'Arsip Statis adalah arsip yang dihasilkan oleh pencipta arsip karena memiliki nilai guna kesejarahan, telah habis retensinya, dan berketerangan dipermanenkan yang telah diverifikasi baik secara langsung maupun tidak langsung oleh ANRI / lembaga kearsipan.',
    'Arsip dinamis dikelola oleh Unit Pengolah / Unit Kearsipan (record center), sedangkan arsip statis dikelola oleh Lembaga Kearsipan (ANRI, Lembaga Kearsipan Daerah, PT).',
    'Ketentuan Umum',
    3,
    3,
    2.40,
    3
)
ON CONFLICT (id) DO NOTHING;
