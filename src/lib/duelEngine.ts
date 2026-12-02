import { 
  Question, 
  QuestionPackage, 
  ExamCategory, 
  DuelPowerUp, 
  DuelPowerUpType, 
  DuelPlayer, 
  DuelState, 
  DuelRound 
} from '../types';

export const DEFAULT_POWER_UPS: DuelPowerUp[] = [
  {
    id: 'SHIELD',
    name: 'Perisai Integritas',
    icon: 'shield',
    description: 'Menjaga streak kombo dan melindungi dari penalti jika salah menjawab.',
    cooldown: 0,
    usesLeft: 2,
  },
  {
    id: 'DOUBLE_SCORE',
    name: 'Double Strike (x2)',
    icon: 'bolt',
    description: 'Menggandakan seluruh poin pada ronde ini jika jawaban Anda benar!',
    cooldown: 0,
    usesLeft: 2,
  },
  {
    id: 'FIFTY_FIFTY',
    name: 'Eliminasi 50:50',
    icon: 'filter_alt',
    description: 'Menghapus 2 opsi jawaban yang salah secara otomatis.',
    cooldown: 0,
    usesLeft: 2,
  },
  {
    id: 'TIME_FREEZE',
    name: 'Time Extension (+8s)',
    icon: 'hourglass_top',
    description: 'Menambahkan 8 detik ekstra pada timer ronde aktif.',
    cooldown: 0,
    usesLeft: 2,
  },
  {
    id: 'ICE_DEBUFF',
    name: 'Ice Freeze Rival',
    icon: 'ac_unit',
    description: 'Membekukan tombol lawan sehingga memperlambat responsnya selama 3 detik.',
    cooldown: 0,
    usesLeft: 1,
  },
  {
    id: 'AI_CLUE',
    name: 'Insight & Hint AI',
    icon: 'psychology',
    description: 'Memberikan petunjuk analisis atau kata kunci untuk menjawab soal.',
    cooldown: 0,
    usesLeft: 2,
  },
];

export interface BotProfile {
  name: string;
  avatar: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  accuracy: number; // 0 - 1
  minResponseTime: number; // seconds
  maxResponseTime: number; // seconds
  title: string;
}

export const BOT_PROFILES: BotProfile[] = [
  {
    name: 'Randi (Pejuang SKD)',
    avatar: 'school',
    difficulty: 'EASY',
    accuracy: 0.65,
    minResponseTime: 6,
    maxResponseTime: 14,
    title: 'Pejuang CPNS Angkatan Baru',
  },
  {
    name: 'Siti (Master CAT BKN)',
    avatar: 'workspace_premium',
    difficulty: 'MEDIUM',
    accuracy: 0.85,
    minResponseTime: 4,
    maxResponseTime: 9,
    title: 'Ranking 1 Tryout Regional',
  },
  {
    name: 'Dr. Hendra (Pakar Statistika)',
    avatar: 'psychology',
    difficulty: 'HARD',
    accuracy: 0.95,
    minResponseTime: 2,
    maxResponseTime: 6,
    title: 'Statistisi Ahli Madya BPS',
  },
];

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function pickRandomQuestions(
  packages: QuestionPackage[], 
  count: number, 
  categoryFilter?: ExamCategory | 'MIX',
  specificPackageId?: string
): Question[] {
  let pool: Question[] = [];

  if (specificPackageId) {
    const pkg = packages.find((p) => p.id === specificPackageId);
    if (pkg && pkg.questions) {
      pool = [...pkg.questions];
    }
  } else {
    for (const pkg of packages) {
      if (!pkg.questions || pkg.questions.length === 0) continue;
      if (!categoryFilter || categoryFilter === 'MIX' || pkg.category === categoryFilter) {
        pool.push(...pkg.questions);
      } else {
        const matchingQs = pkg.questions.filter((q) => q.category === categoryFilter);
        if (matchingQs.length > 0) {
          pool.push(...matchingQs);
        }
      }
    }
  }

  if (pool.length === 0) {
    // Fallback dummy questions
    return Array.from({ length: count }, (_, idx) => ({
      id: `fallback-q-${idx + 1}`,
      category: 'TWK',
      subtopic: 'Pancasila & Tata Negara',
      text: `Soal Latihan Simulasi CAT Standar BKN No. ${idx + 1}: Manakah pengamalan nilai integritas yang paling sesuai dengan kode etik ASN?`,
      options: [
        { key: 'A', text: 'Melaksanakan tugas kedinasan secara jujur, tertib, dan cermat.', score: 5 },
        { key: 'B', text: 'Mengutamakan kepentingan pribadi di atas kepentingan umum.', score: 0 },
        { key: 'C', text: 'Menerima imbalan di luar ketentuan yang berlaku.', score: 0 },
        { key: 'D', text: 'Menyebarkan dokumen rahasia negara ke publik tanpa izin.', score: 0 },
        { key: 'E', text: 'Bekerja hanya saat diawasi pimpinan langsung.', score: 0 },
      ],
      correct_answer: 'A',
      discussion_text: 'ASN berintegritas tinggi selalu memegang teguh kejujuran, akuntabilitas, dan loyalitas terhadap bangsa dan negara sesuai UU ASN.',
    }));
  }

  // Shuffle and take count
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function calculateDuelScore(params: {
  isCorrect: boolean;
  scoreWeight?: number; // for TKP 1-5
  category: string;
  timeTaken: number;
  timeLimit: number;
  currentStreak: number;
  doubleScoreActive: boolean;
}): { points: number; multiplier: number } {
  const { isCorrect, scoreWeight, category, timeTaken, timeLimit, currentStreak, doubleScoreActive } = params;

  if (!isCorrect && category !== 'TKP') {
    return { points: 0, multiplier: 1 };
  }

  let base = 100;
  if (category === 'TKP' && scoreWeight !== undefined) {
    base = scoreWeight * 20; // 5 -> 100, 4 -> 80, etc.
  }

  // Speed Bonus (0 to 50 pts)
  const remainingFraction = Math.max(0, Math.min(1, (timeLimit - timeTaken) / timeLimit));
  const speedBonus = Math.round(remainingFraction * 50);

  // Streak Multiplier
  let multiplier = 1.0;
  if (currentStreak >= 4) multiplier = 2.0;
  else if (currentStreak === 3) multiplier = 1.5;
  else if (currentStreak === 2) multiplier = 1.2;

  let total = Math.round((base + speedBonus) * multiplier);

  if (doubleScoreActive) {
    total *= 2;
  }

  return { points: total, multiplier };
}

export function generateClueForQuestion(q: Question): string {
  if (q.category === 'TWK') {
    return `Petunjuk TWK: Fokus pada nilai konstitusional, hierarki undang-undang, dan prinsip kebangsaan (${q.subtopic || 'Pancasila'}).`;
  }
  if (q.category === 'TIU') {
    return `Petunjuk TIU: Cek pola selisih/rasio antar angka atau premis silogisme yang tidak boleh ditarik di luar fakta soal.`;
  }
  if (q.category === 'TKP') {
    return `Petunjuk TKP: Pilihlah opsi yang paling solutif, bertanggung jawab secara institusi, dan mencerminkan pelayanan publik profesional nilai 5.`;
  }
  return `Petunjuk SKB: Rujuk konsep inti dan regulasi resmi formasi pada sub-materi ${q.subtopic || 'SKB'}.`;
}

export function generateEliminatedOptions(q: Question): string[] {
  const wrongKeys = q.options
    .filter((o) => o.key !== q.correct_answer && (q.category !== 'TKP' || o.score !== 5))
    .map((o) => o.key);

  const shuffled = [...wrongKeys].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 2);
}

export function createDuelSession(
  paramsOrMode:
    | {
        mode: 'BOT' | 'ROOM';
        botDifficulty?: 'EASY' | 'MEDIUM' | 'HARD';
        category: ExamCategory | 'MIX';
        packageTitle: string;
        questions: Question[];
        playerName: string;
        playerAvatar: string;
        timePerRound?: number;
      }
    | 'BOT'
    | 'ROOM',
  playerNameParam?: string,
  playerAvatarParam?: string,
  botDifficultyParam?: 'EASY' | 'MEDIUM' | 'HARD',
  questionsParam?: Question[],
  categoryParam?: ExamCategory | 'MIX',
  packageTitleParam?: string,
  timePerRoundParam?: number
): DuelState {
  let mode: 'BOT' | 'ROOM' = 'BOT';
  let botDifficulty: 'EASY' | 'MEDIUM' | 'HARD' = 'MEDIUM';
  let category: ExamCategory | 'MIX' = 'MIX';
  let packageTitle = 'Simulasi Duel';
  let questions: Question[] = [];
  let playerName = 'Peserta (Anda)';
  let playerAvatar = 'bolt';
  let timePerRound = 18;

  if (typeof paramsOrMode === 'object') {
    mode = paramsOrMode.mode;
    botDifficulty = paramsOrMode.botDifficulty || 'MEDIUM';
    category = paramsOrMode.category;
    packageTitle = paramsOrMode.packageTitle;
    questions = paramsOrMode.questions;
    playerName = paramsOrMode.playerName || 'Peserta (Anda)';
    playerAvatar = paramsOrMode.playerAvatar || 'bolt';
    timePerRound = paramsOrMode.timePerRound || 18;
  } else {
    mode = paramsOrMode;
    playerName = playerNameParam || 'Peserta (Anda)';
    playerAvatar = playerAvatarParam || 'bolt';
    botDifficulty = botDifficultyParam || 'MEDIUM';
    questions = questionsParam || [];
    category = categoryParam || 'MIX';
    packageTitle = packageTitleParam || 'Simulasi Duel';
    timePerRound = timePerRoundParam || 18;
  }

  const botProfile = BOT_PROFILES.find((b) => b.difficulty === botDifficulty) || BOT_PROFILES[1];

  const player1: DuelPlayer = {
    id: 'p1-' + Math.random().toString(36).substring(2, 7),
    name: playerName || 'Peserta (Anda)',
    avatar: playerAvatar || 'bolt',
    isBot: false,
    score: 0,
    streak: 0,
    maxStreak: 0,
    shieldActive: false,
    isFrozen: false,
    doubleScoreActive: false,
    powerUps: DEFAULT_POWER_UPS.map((p) => ({ ...p })),
    answers: {},
  };

  const player2: DuelPlayer = {
    id: mode === 'BOT' ? 'bot-' + botProfile.difficulty.toLowerCase() : 'p2-' + Math.random().toString(36).substring(2, 7),
    name: mode === 'BOT' ? botProfile.name : 'Rival Matchmaker',
    avatar: mode === 'BOT' ? botProfile.avatar : 'target',
    isBot: mode === 'BOT',
    difficulty: botDifficulty,
    score: 0,
    streak: 0,
    maxStreak: 0,
    shieldActive: false,
    isFrozen: false,
    doubleScoreActive: false,
    powerUps: DEFAULT_POWER_UPS.map((p) => ({ ...p })),
    answers: {},
  };

  const rounds: DuelRound[] = questions.map((q, idx) => ({
    roundNumber: idx + 1,
    question: q,
  }));

  return {
    id: 'duel-' + Math.random().toString(36).substring(2, 9),
    mode,
    roomCode: mode === 'ROOM' ? generateRoomCode() : undefined,
    packageTitle,
    category,
    totalRounds: rounds.length,
    currentRoundIndex: 0,
    timePerRound,
    player1,
    player2,
    rounds,
    status: 'IN_GAME',
  };
}

export function simulateBotResponse(
  paramsOrQuestion:
    | {
        question: Question;
        difficulty: 'EASY' | 'MEDIUM' | 'HARD';
        timeLimit?: number;
        isFrozen?: boolean;
      }
    | Question,
  difficultyParam: 'EASY' | 'MEDIUM' | 'HARD' = 'MEDIUM',
  streakParam: number = 0
): { selectedAnswer: string; isCorrect: boolean; timeTaken: number; points: number } {
  let question: Question;
  let difficulty: 'EASY' | 'MEDIUM' | 'HARD' = 'MEDIUM';
  let timeLimit = 18;
  let isFrozen = false;
  let streak = 0;

  if ('options' in paramsOrQuestion) {
    question = paramsOrQuestion;
    difficulty = difficultyParam;
    streak = streakParam;
  } else {
    question = paramsOrQuestion.question;
    difficulty = paramsOrQuestion.difficulty;
    timeLimit = paramsOrQuestion.timeLimit || 18;
    isFrozen = paramsOrQuestion.isFrozen || false;
  }

  const botProfile = BOT_PROFILES.find((b) => b.difficulty === difficulty) || BOT_PROFILES[1];

  let accuracy = botProfile.accuracy;
  if (isFrozen) {
    accuracy = Math.max(0.3, accuracy - 0.25);
  }

  const isCorrect = Math.random() < accuracy;
  let selectedAnswer = question.correct_answer;

  if (!isCorrect) {
    const wrongOptions = (question.options || []).filter((o) => o.key !== question.correct_answer);
    if (wrongOptions.length > 0) {
      selectedAnswer = wrongOptions[Math.floor(Math.random() * wrongOptions.length)].key;
    }
  }

  // Response time calculation
  const minT = botProfile.minResponseTime + (isFrozen ? 3 : 0);
  const maxT = botProfile.maxResponseTime + (isFrozen ? 3 : 0);
  const timeTaken = Math.max(1, Math.min(timeLimit - 1, Math.floor(Math.random() * (maxT - minT + 1)) + minT));

  const selectedOpt = question.options?.find((o) => o.key === selectedAnswer);
  const scoreResult = calculateDuelScore({
    isCorrect,
    scoreWeight: selectedOpt?.score,
    category: question.category || 'TWK',
    timeTaken,
    timeLimit,
    currentStreak: streak,
    doubleScoreActive: false,
  });

  return {
    selectedAnswer,
    isCorrect,
    timeTaken,
    points: scoreResult.points,
  };
}

export interface MMRTier {
  name: string;
  badge: string;
  minMMR: number;
  color: string;
}

export const MMR_TIERS: MMRTier[] = [
  { name: 'Calon Praja', badge: 'eco', minMMR: 0, color: 'text-slate-600 bg-slate-100 border-slate-300' },
  { name: 'Praja Muda', badge: 'military_tech', minMMR: 300, color: 'text-amber-800 bg-amber-100 border-amber-300' },
  { name: 'Analis Terampil', badge: 'workspace_premium', minMMR: 700, color: 'text-sky-800 bg-tiu-soft border-sky-300' },
  { name: 'Statistisi Ahli Pertama', badge: 'stars', minMMR: 1200, color: 'text-yellow-800 bg-yellow-100 border-yellow-400' },
  { name: 'Master CAT BKN', badge: 'diamond', minMMR: 1800, color: 'text-cyan-800 bg-cyan-100 border-cyan-400' },
  { name: 'Grandmaster ASN', badge: 'emoji_events', minMMR: 2500, color: 'text-purple-800 bg-purple-100 border-purple-400' },
];

export function getMMRTier(mmr: number): MMRTier {
  for (let i = MMR_TIERS.length - 1; i >= 0; i--) {
    if (mmr >= MMR_TIERS[i].minMMR) {
      return MMR_TIERS[i];
    }
  }
  return MMR_TIERS[0];
}
