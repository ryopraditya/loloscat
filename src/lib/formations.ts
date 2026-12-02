import { safeGetItem, safeSetItem } from './backend/storageAdapter';

export interface SKBFormation {
  id: string;
  name: string;
  agency: string;
  examType: string;
  description: string;
  defaultDurationMinutes: number;
  clusters: string[];
}

export const DEFAULT_FORMATION_ID = 'statistisi_bps';
const FORMATION_STORAGE_KEY = 'loloscat_selected_formation';

export const SKB_FORMATIONS: SKBFormation[] = [
  {
    id: 'statistisi_bps',
    name: 'Statistisi Ahli Pertama',
    agency: 'Badan Pusat Statistik (BPS)',
    examType: 'SKB_STATISTISI',
    description:
      'Statistika dasar & probabilitas, desain survei & sampling, pengumpulan & pengolahan data, analisis inferensia, indikator makro BPS, serta UU No. 16 Tahun 1997 tentang Statistik.',
    defaultDurationMinutes: 90,
    clusters: [
      'statistik_dasar',
      'persiapan_statistik',
      'pengumpulan_data',
      'pengolahan_data',
      'analisis_data',
      'diseminasi_regulasi',
    ],
  },
  {
    id: 'pranata_komputer',
    name: 'Pranata Komputer Ahli Pertama',
    agency: 'Instansi Pusat & Daerah',
    examType: 'SKB_PRAKOM',
    description:
      'Tata kelola TI, basis data, jaringan komputer, keamanan informasi, pengembangan sistem, dan SPBE.',
    defaultDurationMinutes: 90,
    clusters: ['tata_kelola_ti', 'basis_data', 'jaringan_keamanan', 'pengembangan_sistem'],
  },
  {
    id: 'analis_kebijakan',
    name: 'Analis Kebijakan Ahli Pertama',
    agency: 'Kementerian & Lembaga',
    examType: 'SKB_ANALIS_KEBIJAKAN',
    description:
      'Formulasi, implementasi, evaluasi kebijakan publik, riset kebijakan, dan advokasi kebijakan berbasis bukti.',
    defaultDurationMinutes: 90,
    clusters: ['formulasi_kebijakan', 'evaluasi_kebijakan', 'riset_publik'],
  },
  {
    id: 'auditor',
    name: 'Auditor Ahli Pertama',
    agency: 'APIP / Inspektorat / BPKP',
    examType: 'SKB_AUDITOR',
    description:
      'Standar Audit Intern Pemerintah Indonesia (SAIPI), SPIP, manajemen risiko, dan audit kepatuhan.',
    defaultDurationMinutes: 90,
    clusters: ['audit_intern', 'spip_risiko', 'akuntabilitas_keuangan'],
  },
  {
    id: 'skb_umum',
    name: 'SKB Umum / Custom Formasi',
    agency: 'Lintas Instansi (Import JSON)',
    examType: 'SKB_UMUM',
    description:
      'Mode fleksibel untuk soal SKB hasil import JSON atau CSV dari formasi pilihan Anda.',
    defaultDurationMinutes: 90,
    clusters: ['umum'],
  },
];

export function getAvailableFormations(): SKBFormation[] {
  const cached = safeGetItem('loloscat_dynamic_formations');
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((f: any) => f.isActive !== false);
      }
    } catch {}
  }
  return SKB_FORMATIONS;
}

export function getFormationById(id?: string): SKBFormation {
  const list = getAvailableFormations();
  return list.find((f) => f.id === id) || list[0] || SKB_FORMATIONS[0];
}

export function getSelectedFormationId(): string {
  const list = getAvailableFormations();
  const saved = safeGetItem(FORMATION_STORAGE_KEY);
  if (saved && list.some((f) => f.id === saved)) {
    return saved;
  }
  const defaultItem = list.find((f: any) => f.isDefault);
  return defaultItem?.id || DEFAULT_FORMATION_ID;
}

export function setSelectedFormationId(formationId: string): SKBFormation {
  const target = getFormationById(formationId);
  safeSetItem(FORMATION_STORAGE_KEY, target.id);
  return target;
}
