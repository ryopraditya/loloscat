import { ExamResult, MistakeItem, FlashcardDeck, QuestionCategory } from '../types';
import { calculatePersonalStudyIntelligence, PersonalStudyIntelligenceReport } from './personalIntelligence';

export type StudyIntensity = 'LIGHT' | 'BALANCED' | 'INTENSIVE';

export interface DailyScheduleItem {
  id: string;
  dayIndex: number; // 1 to 7
  dayName: string;
  title: string;
  category: QuestionCategory | 'SIMULATION' | 'MISTAKE_REVIEW';
  subtopic: string;
  targetQuestions: number;
  estimatedMinutes: number;
  isCompleted: boolean;
  priorityRationale: string;
}

export interface AdaptiveStudyPlan2Report {
  intensity: StudyIntensity;
  targetDailyQuestions: number;
  weeklyTargetQuestions: number;
  workloadDistribution: {
    twkPercentage: number;
    tiuPercentage: number;
    tkpPercentage: number;
    simulationPercentage: number;
  };
  weeklySchedule: DailyScheduleItem[];
  overallProgressPercentage: number;
  completedTasksCount: number;
  totalTasksCount: number;
}

const INTENSITY_DAILY_TARGETS: Record<StudyIntensity, number> = {
  LIGHT: 15,
  BALANCED: 30,
  INTENSIVE: 50,
};

const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

/**
 * Generates an evidence-based, balanced 7-day adaptive study plan.
 */
export function generateAdaptiveStudyPlan2(
  results: ExamResult[],
  mistakes: MistakeItem[],
  decks: FlashcardDeck[],
  intensity: StudyIntensity = 'BALANCED',
  completedTaskIds: string[] = []
): AdaptiveStudyPlan2Report {
  const intel = calculatePersonalStudyIntelligence(results, mistakes, decks);
  const targetDailyQuestions = INTENSITY_DAILY_TARGETS[intensity];
  const weeklyTargetQuestions = targetDailyQuestions * 7;

  // 1. Calculate dynamic workload allocation based on subtest status
  let twkWeight = 30;
  let tiuWeight = 35;
  let tkpWeight = 35;

  if (intel.subtests.tiu.status === 'CRITICAL') {
    tiuWeight += 20;
    twkWeight -= 10;
    tkpWeight -= 10;
  } else if (intel.subtests.twk.status === 'CRITICAL') {
    twkWeight += 20;
    tiuWeight -= 10;
    tkpWeight -= 10;
  } else if (intel.subtests.tkp.status === 'CRITICAL') {
    tkpWeight += 20;
    tiuWeight -= 10;
    twkWeight -= 10;
  }

  // Normalize weights
  const totalWeight = twkWeight + tiuWeight + tkpWeight;
  const twkPercentage = Math.round((twkWeight / totalWeight) * 70);
  const tiuPercentage = Math.round((tiuWeight / totalWeight) * 70);
  const tkpPercentage = Math.round((tkpWeight / totalWeight) * 70);
  const simulationPercentage = 30; // 30% allocation for full simulation & review

  // 2. Determine top focus subtopics
  const tiuWeak = intel.topWeakSubtopics.find((s) => s.category === 'TIU')?.name || 'Numerik & Penalaran';
  const twkWeak = intel.topWeakSubtopics.find((s) => s.category === 'TWK')?.name || 'Empat Konsensus Kebangsaan';
  const tkpWeak = intel.topWeakSubtopics.find((s) => s.category === 'TKP')?.name || 'Jejaring Kerja & Profesionalisme';

  // 3. Construct 7-Day Schedule
  const weeklySchedule: DailyScheduleItem[] = [
    {
      id: 'plan-day-1',
      dayIndex: 1,
      dayName: DAY_NAMES[0],
      title: `Drill Subtopik TIU: ${tiuWeak}`,
      category: 'TIU',
      subtopic: tiuWeak,
      targetQuestions: Math.round(targetDailyQuestions * 0.8),
      estimatedMinutes: 25,
      isCompleted: completedTaskIds.includes('plan-day-1'),
      priorityRationale: intel.subtests.tiu.status === 'CRITICAL'
        ? `Skor TIU (${intel.subtests.tiu.averageScore}) di bawah passing grade 80.`
        : 'Penajaman kecepatan logika kuantitatif.',
    },
    {
      id: 'plan-day-2',
      dayIndex: 2,
      dayName: DAY_NAMES[1],
      title: `Review Mistake Bank & Blind Recall`,
      category: 'MISTAKE_REVIEW',
      subtopic: 'Soal Gagal & Catatan Konsep',
      targetQuestions: Math.min(20, Math.max(5, mistakes.filter((m) => !m.is_resolved).length)),
      estimatedMinutes: 20,
      isCompleted: completedTaskIds.includes('plan-day-2'),
      priorityRationale: 'Menguji ulang butir soal yang pernah salah tanpa melihat kunci jawaban.',
    },
    {
      id: 'plan-day-3',
      dayIndex: 3,
      dayName: DAY_NAMES[2],
      title: `Drill Subtopik TWK: ${twkWeak}`,
      category: 'TWK',
      subtopic: twkWeak,
      targetQuestions: targetDailyQuestions,
      estimatedMinutes: 25,
      isCompleted: completedTaskIds.includes('plan-day-3'),
      priorityRationale: `Penguasaan materi pemahaman ideologi dan konstitusi negara.`,
    },
    {
      id: 'plan-day-4',
      dayIndex: 4,
      dayName: DAY_NAMES[3],
      title: `Drill Subtopik TKP: ${tkpWeak}`,
      category: 'TKP',
      subtopic: tkpWeak,
      targetQuestions: targetDailyQuestions,
      estimatedMinutes: 25,
      isCompleted: completedTaskIds.includes('plan-day-4'),
      priorityRationale: 'Melatih pola pikir integritas dan pelayanan publik poin 5.',
    },
    {
      id: 'plan-day-5',
      dayIndex: 5,
      dayName: DAY_NAMES[4],
      title: 'Simulasi CAT 110 Menit BKN (Official Timer)',
      category: 'SIMULATION',
      subtopic: 'Simulasi Full 110 Soal',
      targetQuestions: 110,
      estimatedMinutes: 100,
      isCompleted: completedTaskIds.includes('plan-day-5'),
      priorityRationale: 'Uji daya tahan fokus 100 menit dan integrasi strategi manajemen waktu.',
    },
    {
      id: 'plan-day-6',
      dayIndex: 6,
      dayName: DAY_NAMES[5],
      title: 'Flashcard Spaced Repetition & Regulasi',
      category: 'TWK',
      subtopic: 'Regulasi & Pengetahuan Umum',
      targetQuestions: 30,
      estimatedMinutes: 20,
      isCompleted: completedTaskIds.includes('plan-day-6'),
      priorityRationale: 'Memperkuat memori jangka panjang undang-undang dan pasal kunci.',
    },
    {
      id: 'plan-day-7',
      dayIndex: 7,
      dayName: DAY_NAMES[6],
      title: 'Evaluasi Mingguan & Perbaikan Nilai Ambang Batas',
      category: 'MISTAKE_REVIEW',
      subtopic: 'Targeted Remedial Sprint',
      targetQuestions: Math.round(targetDailyQuestions * 0.7),
      estimatedMinutes: 30,
      isCompleted: completedTaskIds.includes('plan-day-7'),
      priorityRationale: 'Menutup kelemahan pekan ini sebelum beralih ke siklus belajar berikutnya.',
    },
  ];

  const completedCount = weeklySchedule.filter((s) => s.isCompleted).length;
  const overallProgressPercentage = Math.round((completedCount / weeklySchedule.length) * 100);

  return {
    intensity,
    targetDailyQuestions,
    weeklyTargetQuestions,
    workloadDistribution: {
      twkPercentage,
      tiuPercentage,
      tkpPercentage,
      simulationPercentage,
    },
    weeklySchedule,
    overallProgressPercentage,
    completedTasksCount: completedCount,
    totalTasksCount: weeklySchedule.length,
  };
}
