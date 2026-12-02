import JSZip from 'jszip';
import { Question } from '../types';
import { uploadImageToStorage } from './backend/storage';
import { extractJSONMetadata, JSONFileMetadata, validateQuestionsJSON } from './jsonValidator';

export type ImageUploaderFn = (
  fileOrBlob: Blob | File,
  fileName: string
) => Promise<{ url: string; key: string; error: string | null }>;

export interface ZipImportResult {
  isValid: boolean;
  metadata: JSONFileMetadata | null;
  questions: Omit<Question, 'id' | 'package_id'>[];
  errors: string[];
  warnings: string[];
  matchedImagesCount: number;
  missingImages: string[];
  totalImagesInZip: number;
  jsonFileNames: string[];
}

export type AiPromptPresetId =
  | 'SKD_FULL_2026'
  | 'TIU_FIGURAL_2026'
  | 'TWK_TKP_HOTS_2026'
  | 'SKB_STATISTISI_2026';

export interface AiPromptPreset {
  id: AiPromptPresetId;
  label: string;
  badge: string;
  defaultTitle: string;
  description: string;
}

export const AI_PROMPT_PRESETS: AiPromptPreset[] = [
  {
    id: 'SKD_FULL_2026',
    label: 'SKD CPNS 2026 Penuh (110 Soal)',
    badge: 'KepmenPANRB 674/2026',
    defaultTitle: 'Tryout SKD CPNS 2026 — Paket Baru',
    description:
      '30 TWK (@TanyaCPNS & Bahasa Indonesia analitis), 35 TIU (Penalaran Induktif, Perbandingan 2-3 Data, & Figural SVG Matriks/Serial/Analogi), dan 45 TKP (@bimbelcpns & Adaptasi TIK).',
  },
  {
    id: 'TIU_FIGURAL_2026',
    label: 'Drill TIU 2026 + Figural SVG (35 Soal)',
    badge: 'TIU & SVG',
    defaultTitle: 'Drill Intensif TIU CPNS 2026 (Verbal, Numerik & Figural SVG)',
    description:
      'Fokus subtes TIU 2026: Penalaran Induktif, Silogisme, Analitis, Berhitung, Deret, Perbandingan 2-3 Data, Soal Cerita, plus diagram SVG Matriks/Serial/Analogi.',
  },
  {
    id: 'TWK_TKP_HOTS_2026',
    label: 'Drill TWK & TKP HOTS 2026 (50 Soal)',
    badge: '@TanyaCPNS & @bimbelcpns',
    defaultTitle: 'Drill HOTS TWK & TKP CPNS 2026',
    description:
      '25 TWK studi kasus HOTS (Empat Konsensus, Bahasa Indonesia evaluasi/refleksi, Integritas, Bela Negara, Nasionalisme) + 25 TKP Ber-AKHLAK skor 1-5.',
  },
  {
    id: 'SKB_STATISTISI_2026',
    label: 'SKB Statistisi Ahli Pertama BPS (60 Soal)',
    badge: 'GSBPM & UU 16/1997',
    defaultTitle: 'Tryout SKB Statistisi Ahli Pertama BPS 2026',
    description:
      '6 klaster GSBPM lengkap (Statistika Dasar, Persiapan/Sampling, Pengumpulan, Pengolahan, Analisis & Indikator Makro BPS, Diseminasi & UU No. 16/1997).',
  },
];

const IMAGE_EXTENSIONS = new Set(['.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif']);

function normalizeZipPath(rawPath: string): string {
  return rawPath
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/^\/+/, '')
    .trim()
    .toLowerCase();
}

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

function getBasename(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/');
  const parts = normalized.split('/').filter(Boolean);
  return parts[parts.length - 1] || normalized;
}

function mimeTypeFromFilename(fileName: string): string {
  const ext = getExtension(fileName);
  switch (ext) {
    case '.svg':
      return 'image/svg+xml';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    default:
      return 'application/octet-stream';
  }
}

function isExternalOrDataUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/figural/')
  );
}

/**
 * Extracts a ZIP tryout bundle containing JSON question file(s) and referenced images,
 * uploads images via `uploadImageFn` (Supabase Storage + DataURL fallback), and rewrites URLs.
 */
export async function extractTryoutZip(
  fileOrBuffer: Blob | File | ArrayBuffer | Uint8Array,
  uploadImageFn: ImageUploaderFn = uploadImageToStorage
): Promise<ZipImportResult> {
  const errors: string[] = [];
  const warnings: string[] = [];

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(fileOrBuffer);
  } catch (err: any) {
    return {
      isValid: false,
      metadata: null,
      questions: [],
      errors: [`File ZIP tidak dapat dibaca atau rusak: ${err?.message || 'Unknown error'}`],
      warnings: [],
      matchedImagesCount: 0,
      missingImages: [],
      totalImagesInZip: 0,
      jsonFileNames: [],
    };
  }

  const jsonEntries: { path: string; entry: JSZip.JSZipObject }[] = [];
  const imageEntriesByExact = new Map<string, JSZip.JSZipObject>();
  const imageEntriesByStripped = new Map<string, JSZip.JSZipObject>();
  const imageEntriesByBase = new Map<string, JSZip.JSZipObject>();
  let totalImagesInZip = 0;

  zip.forEach((relPath, entry) => {
    if (entry.dir) return;
    const norm = normalizeZipPath(relPath);
    if (!norm || norm.startsWith('__macosx/') || norm.endsWith('.ds_store') || norm.endsWith('thumbs.db')) {
      return;
    }

    const ext = getExtension(norm);
    if (ext === '.json') {
      jsonEntries.push({ path: norm, entry });
    } else if (IMAGE_EXTENSIONS.has(ext)) {
      totalImagesInZip += 1;
      imageEntriesByExact.set(norm, entry);

      // Handle archives wrapped in a single root folder (e.g., "paket-4/images/fig1.svg")
      const slashIdx = norm.indexOf('/');
      if (slashIdx > 0) {
        const withoutTop = norm.slice(slashIdx + 1);
        if (!imageEntriesByStripped.has(withoutTop)) {
          imageEntriesByStripped.set(withoutTop, entry);
        }
      }

      const base = getBasename(norm);
      if (!imageEntriesByBase.has(base)) {
        imageEntriesByBase.set(base, entry);
      }
    }
  });

  if (jsonEntries.length === 0) {
    return {
      isValid: false,
      metadata: null,
      questions: [],
      errors: ['Tidak ditemukan file .json di dalam arsip ZIP. Pastikan terdapat file package.json atau daftar soal JSON.'],
      warnings: [],
      matchedImagesCount: 0,
      missingImages: [],
      totalImagesInZip,
      jsonFileNames: [],
    };
  }

  // Filter out manifest.json if multiple json files exist
  const candidateJson = jsonEntries.filter(
    (j) => getBasename(j.path) !== 'manifest.json' || jsonEntries.length === 1
  );

  // If a primary package file exists alongside nothing else or is explicitly named package.json/tryout.json
  const primaryNames = new Set(['package.json', 'tryout.json', 'soal.json', 'questions.json']);
  const explicitPrimary = candidateJson.find((j) => primaryNames.has(getBasename(j.path)));

  let combinedRaw: any = null;
  const jsonFileNames: string[] = [];

  if (candidateJson.length === 1 || explicitPrimary) {
    const chosen = explicitPrimary || candidateJson[0];
    jsonFileNames.push(chosen.path);
    try {
      const txt = await chosen.entry.async('string');
      combinedRaw = JSON.parse(txt);
    } catch (err: any) {
      errors.push(`Gagal mengurai JSON (${chosen.path}): ${err?.message || 'Syntax error'}`);
    }
  } else {
    // Merge multiple subtopic JSON files inside the ZIP cleanly
    const mergedQuestions: any[] = [];
    let inferredTitle = '';
    let inferredCategory = '';
    let inferredDesc = '';
    let inferredTime = 0;

    for (const jf of candidateJson) {
      jsonFileNames.push(jf.path);
      try {
        const txt = await jf.entry.async('string');
        const parsed = JSON.parse(txt);
        if (!inferredTitle && typeof (parsed.package_title || parsed.title) === 'string') {
          inferredTitle = parsed.package_title || parsed.title;
        }
        if (!inferredCategory && typeof parsed.category === 'string') {
          inferredCategory = parsed.category;
        }
        if (!inferredDesc && typeof parsed.description === 'string') {
          inferredDesc = parsed.description;
        }
        if (!inferredTime && typeof parsed.time_limit_minutes === 'number') {
          inferredTime = parsed.time_limit_minutes;
        }
        const list = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed.questions)
          ? parsed.questions
          : [];
        const fileCat = parsed.category;
        const fileSub = parsed.subtopic || parsed.sub_topic;
        for (const item of list) {
          mergedQuestions.push({
            ...item,
            category: item.category || fileCat,
            subtopic: item.subtopic || item.sub_topic || fileSub,
          });
        }
      } catch (err: any) {
        errors.push(`Gagal mengurai JSON (${jf.path}): ${err?.message || 'Syntax error'}`);
      }
    }

    combinedRaw = {
      package_title: inferredTitle || undefined,
      category: inferredCategory || undefined,
      description: inferredDesc || undefined,
      time_limit_minutes: inferredTime || undefined,
      questions: mergedQuestions,
    };
  }

  if (errors.length > 0 || !combinedRaw) {
    return {
      isValid: false,
      metadata: null,
      questions: [],
      errors: errors.length > 0 ? errors : ['Isi file JSON di dalam ZIP kosong atau tidak valid.'],
      warnings,
      matchedImagesCount: 0,
      missingImages: [],
      totalImagesInZip,
      jsonFileNames,
    };
  }

  const metadata = extractJSONMetadata(combinedRaw);
  const defaultSub = metadata?.allSubtopics[0] || 'Umum';
  const validation = validateQuestionsJSON(combinedRaw, defaultSub);

  if (!validation.isValid) {
    return {
      isValid: false,
      metadata,
      questions: [],
      errors: validation.errors,
      warnings: [...warnings, ...validation.warnings],
      matchedImagesCount: 0,
      missingImages: [],
      totalImagesInZip,
      jsonFileNames,
    };
  }

  const allWarnings = [...warnings, ...validation.warnings];
  const uploadedCache = new Map<string, string>();
  const missingSet = new Set<string>();
  let matchedImagesCount = 0;

  const findZipImageEntry = (refUrl: string): JSZip.JSZipObject | undefined => {
    const normRef = normalizeZipPath(refUrl);
    return (
      imageEntriesByExact.get(normRef) ||
      imageEntriesByStripped.get(normRef) ||
      imageEntriesByBase.get(getBasename(normRef))
    );
  };

  const resolveImageRef = async (refUrl: string | null | undefined): Promise<string | null> => {
    if (!refUrl || typeof refUrl !== 'string' || !refUrl.trim()) return null;
    if (isExternalOrDataUrl(refUrl)) return refUrl.trim();

    const normKey = normalizeZipPath(refUrl);
    if (uploadedCache.has(normKey)) {
      return uploadedCache.get(normKey)!;
    }

    const entry = findZipImageEntry(refUrl);
    if (!entry) {
      missingSet.add(refUrl);
      return refUrl;
    }

    const baseName = getBasename(entry.name);
    const mimeType = mimeTypeFromFilename(baseName);
    const bytes = await entry.async('uint8array');
    const safeBytes = new Uint8Array(bytes.byteLength);
    safeBytes.set(bytes);
    const blob = new Blob([safeBytes.buffer], { type: mimeType });

    const uploaded = await uploadImageFn(blob, baseName);
    uploadedCache.set(normKey, uploaded.url);
    matchedImagesCount += 1;
    return uploaded.url;
  };

  const hydratedQuestions: Omit<Question, 'id' | 'package_id'>[] = [];
  for (const q of validation.questions) {
    const resolvedQImg = await resolveImageRef(q.image_url);
    const resolvedDiscImg = await resolveImageRef(q.discussion_image_url);
    hydratedQuestions.push({
      ...q,
      image_url: resolvedQImg,
      discussion_image_url: resolvedDiscImg,
    });
  }

  const missingImages = [...missingSet];
  if (missingImages.length > 0) {
    allWarnings.push(
      `${missingImages.length} referensi gambar tidak ditemukan di dalam ZIP (${missingImages.slice(0, 3).join(', ')}${missingImages.length > 3 ? ', ...' : ''}).`
    );
  }

  return {
    isValid: true,
    metadata,
    questions: hydratedQuestions,
    errors: [],
    warnings: allWarnings,
    matchedImagesCount,
    missingImages,
    totalImagesInZip,
    jsonFileNames,
  };
}

/**
 * Generates a working sample CPNS 2026 ZIP package containing package.json + sample SVG image.
 */
export async function generateSampleTryoutZipBlob(): Promise<Blob> {
  const zip = new JSZip();

  const sampleSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 454" width="760" height="454" role="img" aria-label="Contoh Matriks 2x2">
  <rect x="0" y="0" width="760" height="454" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <text x="380" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#0F172A">Contoh Matriks 2×2 — Lengkapi Kotak Kosong (?)</text>
  <rect x="262" y="36" width="112" height="112" rx="12" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
  <circle cx="318" cy="92" r="28" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.5"/>
  <line x1="318" y1="92" x2="318" y2="68" stroke="#1F84E0" stroke-width="3.5" stroke-linecap="round"/>
  <rect x="386" y="36" width="112" height="112" rx="12" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
  <circle cx="442" cy="92" r="28" fill="#DBEAFE" stroke="#0F172A" stroke-width="2.5"/>
  <line x1="442" y1="92" x2="466" y2="92" stroke="#1F84E0" stroke-width="3.5" stroke-linecap="round"/>
  <rect x="262" y="160" width="112" height="112" rx="12" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
  <rect x="292" y="190" width="52" height="52" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.5"/>
  <line x1="318" y1="216" x2="340" y2="216" stroke="#1F84E0" stroke-width="3.5" stroke-linecap="round"/>
  <rect x="386" y="160" width="112" height="112" rx="12" fill="#EFF6FF" stroke="#1F84E0" stroke-width="2.5" stroke-dasharray="6 4"/>
  <text x="442" y="228" text-anchor="middle" font-family="system-ui, sans-serif" font-size="34" font-weight="800" fill="#1F84E0">?</text>
  <line x1="36" y1="286" x2="724" y2="286" stroke="#E2E8F0" stroke-width="1.5" stroke-dasharray="6 5"/>
  <text x="380" y="302" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#64748B">PILIHAN JAWABAN</text>
  <rect x="34" y="314" width="124" height="124" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="72" y="338" width="48" height="48" fill="#DBEAFE" stroke="#0F172A" stroke-width="2.2"/>
  <line x1="96" y1="362" x2="96" y2="386" stroke="#1F84E0" stroke-width="3.2" stroke-linecap="round"/>
  <text x="96" y="424" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#0F172A">A</text>
  <rect x="176" y="314" width="124" height="124" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="214" y="338" width="48" height="48" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2"/>
  <line x1="238" y1="362" x2="238" y2="386" stroke="#1F84E0" stroke-width="3.2" stroke-linecap="round"/>
  <text x="238" y="424" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#0F172A">B</text>
  <rect x="318" y="314" width="124" height="124" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="356" y="338" width="48" height="48" fill="#DBEAFE" stroke="#0F172A" stroke-width="2.2"/>
  <line x1="380" y1="362" x2="356" y2="362" stroke="#1F84E0" stroke-width="3.2" stroke-linecap="round"/>
  <text x="380" y="424" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#0F172A">C</text>
  <rect x="460" y="314" width="124" height="124" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <circle cx="522" cy="362" r="24" fill="#DBEAFE" stroke="#0F172A" stroke-width="2.2"/>
  <line x1="522" y1="362" x2="522" y2="386" stroke="#1F84E0" stroke-width="3.2" stroke-linecap="round"/>
  <text x="522" y="424" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#0F172A">D</text>
  <rect x="602" y="314" width="124" height="124" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="640" y="338" width="48" height="48" fill="#DBEAFE" stroke="#0F172A" stroke-width="2.2"/>
  <line x1="664" y1="362" x2="664" y2="338" stroke="#1F84E0" stroke-width="3.2" stroke-linecap="round"/>
  <text x="664" y="424" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#0F172A">E</text>
</svg>
`;

  const samplePackage = {
    package_title: 'Contoh Paket Tryout CPNS 2026 (ZIP + Gambar SVG)',
    category: 'SKD',
    description: 'Template paket tryout CPNS 2026 siap import berisi contoh TWK, TIU Figural SVG, dan TKP Adaptasi TIK.',
    time_limit_minutes: 100,
    passing_grade_twk: 65,
    passing_grade_tiu: 80,
    passing_grade_tkp: 166,
    questions: [
      {
        question_number: 1,
        category: 'TWK',
        subtopic: 'Empat Konsensus Kebangsaan',
        text: 'Dalam merumuskan kebijakan bantuan daerah tertinggal agar tepat sasaran dan tidak memicu kecemburuan antarwilayah, asas Empat Konsensus Kebangsaan yang menjadi landasan utama keadilan distributif adalah...',
        image_url: null,
        options: [
          { key: 'A', text: 'Sila ke-5 Pancasila (Keadilan Sosial bagi Seluruh Rakyat Indonesia) dan prinsip NKRI yang berkeadilan', score: 5 },
          { key: 'B', text: 'Prinsip sentralisasi anggaran hanya pada kota dengan penduduk terbanyak', score: 0 },
          { key: 'C', text: 'Otonomi mutlak tanpa pengawasan pemerintah pusat', score: 0 },
          { key: 'D', text: 'Kebijakan pasar bebas tanpa intervensi negara', score: 0 },
          { key: 'E', text: 'Pembagian bantuan hanya berdasarkan daerah pemilihan tertentu', score: 0 },
        ],
        correct_answer: 'A',
        discussion_text: 'Sila ke-5 Pancasila menegaskan keadilan sosial bagi seluruh rakyat Indonesia sebagai dasar pemerataan pembangunan di seluruh wilayah NKRI.',
      },
      {
        question_number: 2,
        category: 'TIU',
        subtopic: 'Figural: Penalaran Matriks',
        text: 'Perhatikan matriks 2×2 berikut. Gambar manakah yang paling tepat untuk melengkapi kotak bertanda tanya (?)?',
        image_url: 'images/contoh-matriks-01.svg',
        options: [
          { key: 'A', text: 'Gambar A', score: 0 },
          { key: 'B', text: 'Gambar B', score: 0 },
          { key: 'C', text: 'Gambar C', score: 0 },
          { key: 'D', text: 'Gambar D', score: 0 },
          { key: 'E', text: 'Gambar E', score: 0 },
        ].map((o) => (o.key === 'A' ? { ...o, score: 5 } : o)),
        correct_answer: 'A',
        discussion_text: 'Dari kiri ke kanan, bangun luar berubah isian dari putih menjadi biru muda, dan jarum penunjuk berputar +90° searah jarum jam (kanan → bawah). Maka pada baris 2 kotak (?) berisi Persegi Biru Muda dengan jarum menghadap ke bawah, yaitu Gambar A.',
      },
      {
        question_number: 3,
        category: 'TKP',
        subtopic: 'Adaptasi terhadap Perkembangan TIK',
        text: 'Unit kerja Anda mengadopsi aplikasi baru berbasis web untuk verifikasi berkas, namun sebagian rekan kesulitan memakainya mendekati tenggat mingguan. Sikap terbaik Anda adalah...',
        image_url: null,
        options: [
          { key: 'A', text: 'Mempelajari aplikasi tersebut hingga mahir lalu membuat panduan singkat dan mendampingi rekan agar proses tim tetap tepat waktu.', score: 5 },
          { key: 'B', text: 'Menguasai aplikasi untuk pekerjaan sendiri dan membantu rekan apabila sempat saja.', score: 4 },
          { key: 'C', text: 'Memakai aplikasi seadanya sambil berharap tim IT memberi pelatihan ulang nanti.', score: 3 },
          { key: 'D', text: 'Mencatat berkas di buku manual terlebih dahulu karena merasa lebih aman.', score: 2 },
          { key: 'E', text: 'Meminta pimpinan menunda kewajiban pemakaian aplikasi baru selama enam bulan.', score: 1 },
        ],
        correct_answer: 'A',
        discussion_text: 'Opsi A (skor 5) menunjukkan adaptasi aktif terhadap perkembangan TIK sekaligus jiwa kolaboratif untuk membantu efektivitas tim.',
      },
    ],
  };

  zip.file('package.json', JSON.stringify(samplePackage, null, 2) + '\n');
  zip.file('images/contoh-matriks-01.svg', sampleSvg);
  zip.file(
    'README.txt',
    [
      'STRUKTUR ARCHIVE ZIP TRYOUT LOLOSCAT (2026)',
      '===========================================',
      '1. Simpan metadata & array soal di package.json (bisa juga dipecah per subtes, misal twk.json + tiu.json + tkp.json).',
      '2. Simpan seluruh file gambar (.svg / .png / .jpg / .webp) di folder images/.',
      '3. Pada setiap soal bergambar, isi field "image_url": "images/nama-file.svg".',
      '4. Upload file .zip langsung di halaman /import pada menu Admin LolosCAT.',
    ].join('\n')
  );

  return zip.generateAsync({ type: 'blob' });
}

export function buildAiTryoutPrompt(presetId: AiPromptPresetId, customTitle?: string): string {
  const preset = AI_PROMPT_PRESETS.find((p) => p.id === presetId) || AI_PROMPT_PRESETS[0];
  const titleLine = customTitle?.trim() ? customTitle.trim() : preset.defaultTitle;

  const blueprintSection: Record<AiPromptPresetId, string> = {
    SKD_FULL_2026: `KOMPOSISI WAJIB — 110 SOAL SKD CPNS 2026 (Durasi: 100 Menit, Kategori: "SKD"):
1. TWK (30 Soal — Gaya Studi Kasus HOTS ala @TanyaCPNS, opsi homogen menuntut penalaran, bukan hafalan kaku):
   - Nasionalisme (6 soal)
   - Integritas (6 soal)
   - Bela Negara (6 soal)
   - Empat Konsensus Kebangsaan: Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika (6 soal)
   - Bahasa Indonesia: evaluasi & refleksi informasi, kalimat efektif, EYD V (6 soal)
2. TIU (35 Soal — WAJIB patuh KepmenPANRB No. 674/2026: JANGAN buat Analogi Kata dan JANGAN buat Ketidaksamaan Gambar!):
   - Verbal (11 soal): Penalaran Induktif (4 soal — WAJIB 2026), Silogisme (4 soal), Penalaran Analitis (3 soal)
   - Numerik (16 soal): Berhitung Cepat (4 soal), Deret Bilangan/Huruf (4 soal), Perbandingan Kuantitatif 2 & 3 Data P/Q/R (4 soal — WAJIB 2026), Soal Cerita (4 soal)
   - Figural (8 soal): Penalaran Matriks 2x2/3x3 (3 soal — WAJIB 2026), Serial Gambar (3 soal), Analogi Gambar (2 soal)
     * UNTUK 8 SOAL FIGURAL: buatkan masing-masing 1 file SVG vektor tajam di folder \`images/figural-01.svg\` s.d. \`images/figural-08.svg\` (latar putih \`#FFFFFF\`, menampilkan diagram stimulus di atas + kotak pilihan berlabel A, B, C, D, E di bawah secara akurat dan tidak ambigu). Pada JSON isi \`"image_url": "images/figural-01.svg"\` dan \`options\` berisi \`[{"key":"A","text":"Gambar A","score":...}, ..., {"key":"E","text":"Gambar E","score":...}]\`.
3. TKP (45 Soal — Gaya ASN Ber-AKHLAK ala @bimbelcpns, skor WAJIB unik {5, 4, 3, 2, 1} tanpa skor kembar):
   - Pelayanan Publik (8 soal), Jejaring Kerja (7 soal), Sosial Budaya (7 soal), Adaptasi terhadap Perkembangan TIK [AI, SPBE, Keamanan Siber] (8 soal), Profesionalisme (8 soal), Anti-Radikalisme (7 soal).`,

    TIU_FIGURAL_2026: `KOMPOSISI WAJIB — 35 SOAL TIU CPNS 2026 (Durasi: 45 Menit, Kategori: "SKD"):
WAJIB patuh KepmenPANRB No. 674/2026 (TANPA Analogi Kata dan TANPA Ketidaksamaan Gambar):
- Verbal (11 soal): Penalaran Induktif (4), Silogisme (4), Penalaran Analitis (3)
- Numerik (16 soal): Berhitung Cepat (4), Deret Bilangan/Huruf (4), Perbandingan Kuantitatif 2 & 3 Data (4), Soal Cerita (4)
- Figural (8 soal + 8 SVG di \`images/\`): Penalaran Matriks 2x2/3x3 (3), Serial Gambar (3), Analogi Gambar (2).
  Setiap soal figural WAJIB disertai file SVG vektor latar putih \`#FFFFFF\` yang memuat stimulus + kotak opsi A, B, C, D, E di \`images/figural-XX.svg\`.`,

    TWK_TKP_HOTS_2026: `KOMPOSISI WAJIB — 50 SOAL DRILL TWK & TKP HOTS 2026 (Durasi: 45 Menit, Kategori: "SKD"):
- 25 Soal TWK HOTS gaya @TanyaCPNS (5 Nasionalisme, 5 Integritas, 5 Bela Negara, 5 Empat Konsensus Kebangsaan, 5 Bahasa Indonesia literasi evaluasi & refleksi informasi). Semua pilihan A-E harus tampak masuk akal sehingga menguji penalaran, bukan hafalan pasal.
- 25 Soal TKP Ber-AKHLAK gaya @bimbelcpns (4 Pelayanan Publik, 4 Jejaring Kerja, 4 Sosial Budaya, 5 Adaptasi Perkembangan TIK/AI/SPBE, 4 Profesionalisme, 4 Anti-Radikalisme). Setiap soal TKP WAJIB memiliki skor unik {5, 4, 3, 2, 1} dan \`correct_answer\` sama dengan huruf opsi berskor 5.`,

    SKB_STATISTISI_2026: `KOMPOSISI WAJIB — 60 SOAL SKB STATISTISI AHLI PERTAMA BPS (Durasi: 90 Menit, Kategori: "SKB"):
Distribusikan merata 10 soal per klaster siklus GSBPM & UU No. 16 Tahun 1997:
1. Statistika Dasar & Probabilitas (10)
2. Persiapan Statistik & Teknik Sampling [SRS, Stratified, Cluster, PPS, Deff, Romantik, SDI] (10)
3. Pengumpulan Data [CAPI/CAWI/CATI/PAPI, Kompromin, Non-sampling error, Spot check] (10)
4. Pengolahan & Validasi Data [Editing, Coding KBLI/KBJI, Imputasi, Design weight Horvitz-Thompson, Outlier] (10)
5. Analisis Data & Indikator Makro BPS [Uji hipotesis, Regresi/VIF, Inflasi IHK, PDRB ADHK/ADHB, TPT/TPAK] (10)
6. Diseminasi & UU No. 16/1997 [Kerahasiaan responden, RSE, Metadata, Advance Release Calendar] (10).`,
  };

  return `Buatkan 1 paket soal Tryout CPNS 2026 berkualitas tinggi berstandar resmi BKN (KepmenPANRB No. 674/2026 & PermenPANRB No. 18/2026) dengan judul:
"${titleLine}"

${blueprintSection[presetId]}

FORMAT OUTPUT & PENGEMASAN ZIP (WAJIB IKUTI PERSIS):
1. Kemas seluruh output menjadi 1 file arsip \`.zip\` siap unduh (misalnya \`paket_tryout_loloscat.zip\`) yang berisi:
   - \`package.json\` di root ZIP
   - Folder \`images/\` berisi seluruh file \`.svg\` yang direferensikan soal figural (jika ada)
2. Gunakan struktur skema JSON berikut pada \`package.json\`:
\`\`\`json
{
  "package_title": "${titleLine}",
  "category": "${presetId === 'SKB_STATISTISI_2026' ? 'SKB' : 'SKD'}",
  "description": "Deskripsi singkat paket soal standar CPNS 2026.",
  "time_limit_minutes": ${presetId === 'SKD_FULL_2026' ? 100 : presetId === 'SKB_STATISTISI_2026' ? 90 : 45},
  "passing_grade_twk": 65,
  "passing_grade_tiu": 80,
  "passing_grade_tkp": 166,
  "questions": [
    {
      "question_number": 1,
      "category": "TWK | TIU | TKP | SKB",
      "subtopic": "Nama Subtopik 2026",
      "text": "Narasi soal lengkap (gunakan $...$ untuk rumus matematika LaTeX bila perlu).",
      "image_url": "images/figural-01.svg atau null jika tidak bergambar",
      "options": [
        { "key": "A", "text": "Teks opsi A", "score": 5 },
        { "key": "B", "text": "Teks opsi B", "score": 0 },
        { "key": "C", "text": "Teks opsi C", "score": 0 },
        { "key": "D", "text": "Teks opsi D", "score": 0 },
        { "key": "E", "text": "Teks opsi E", "score": 0 }
      ],
      "correct_answer": "A",
      "discussion_text": "Pembahasan lengkap dengan logika eliminasi / langkah matematis."
    }
  ]
}
\`\`\`

ATURAN KUALITAS KETAT:
- Untuk TWK, TIU, dan SKB: opsi benar diberi \`"score": 5\`, 4 opsi lainnya diberi \`"score": 0\`.
- Untuk TKP: kelima opsi WAJIB memakai skor berbeda lengkap \`5, 4, 3, 2, 1\`, dan \`"correct_answer"\` diisi huruf opsi yang berskor \`5\`.
- Pastikan tidak ada kunci jawaban salah, hitung ulang seluruh soal numerik sebelum menuliskan ke JSON, dan pastikan gambar SVG pada \`images/*.svg\` konsisten 100% dengan \`correct_answer\` dan \`discussion_text\`.
- Jika lingkungan chat kamu memiliki tool eksekusi Python/file, langsung buat dan berikan tautan unduh file \`.zip\`-nya. Jika tidak ada fitur unduh ZIP, berikan skrip Python lengkap untuk langsung mem-package \`package.json\` + \`images/*.svg\` menjadi \`.zip\` dalam satu kali run.`;
}
