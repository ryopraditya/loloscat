import { describe, it, expect, beforeEach, vi } from 'vitest';
import { 
  authSignIn, 
  authSignUp, 
  getUserRole, 
  setUserRole, 
  getQuestionPackages, 
  saveQuestionPackageWithQuestions,
  saveExamResult,
  getExamResults,
  recordMistakes,
  getMistakeBank,
  resolveMistakeItem,
  getFlashcardDecks,
  createFlashcardDeck,
  updateFlashcardRating,
  initializeLocalData,
  safeClearStorage
} from '../lib/backend';
import { calculateExamScore } from '../lib/scoring';
import { calculateSM2 } from '../lib/spacedRepetition';
import { 
  createDuelSession, 
  calculateDuelScore, 
  simulateBotResponse 
} from '../lib/duelEngine';
import { compressCanvas } from '../lib/imageCompression';
import { QuestionPackage, Question } from '../types';

describe('End-to-End User Journey Integration Suite', () => {
  beforeEach(() => {
    safeClearStorage();
    initializeLocalData();
  });

  it('Journey Step 1: Candidate Sign-In & Role Persistence', async () => {
    const authRes = await authSignUp('calon.asn@example.com', 'SecurePass123!', 'Calon ASN');
    expect(authRes.user).toBeDefined();
    expect(authRes.user.email).toBe('calon.asn@example.com');
    expect(authRes.user.role).toBe('PESERTA');

    setUserRole('PESERTA');
    expect(getUserRole()).toBe('PESERTA');
  });

  it('Journey Step 2: Package Loading & Custom Package Ingestion', async () => {
    const packages = await getQuestionPackages();
    expect(Array.isArray(packages)).toBe(true);

    const newPkg: Omit<QuestionPackage, 'id'> = {
      title: 'Paket Simulasi Mandiri 2024',
      category: 'SKD',
      passing_grade_twk: 65,
      passing_grade_tiu: 80,
      passing_grade_tkp: 166,
      time_limit_minutes: 100,
      total_questions: 2,
    };

    const newQuestions: Omit<Question, 'id' | 'package_id'>[] = [
      {
        question_number: 1,
        category: 'TWK',
        subtopic: 'Pancasila',
        text: 'Pancasila sebagai ideologi terbuka bermakna bahwa...',
        options: [
          { key: 'A', text: 'Menerima segala bentuk perubahan tanpa seleksi' },
          { key: 'B', text: 'Nilai-nilai dasarnya tetap namun dapat dikembangkan sesuai dinamika zaman', score: 5 },
          { key: 'C', text: 'Dapat diubah seluruh pasalnya oleh MPR' },
          { key: 'D', text: 'Mengikuti paham liberalisme modern' },
          { key: 'E', text: 'Hanya berlaku untuk instansi pemerintah' },
        ],
        correct_answer: 'B',
        discussion_text: 'Pancasila bersifat luwes dan dinamis tanpa mengubah nilai dasarnya.',
      },
      {
        question_number: 2,
        category: 'TKP',
        subtopic: 'Pelayanan Publik',
        text: 'Ketika seorang warga lansia kesulitan menggunakan antrean digital di loket, sikap Anda:',
        options: [
          { key: 'A', text: 'Membiarkannya bertanya ke satpam', score: 1 },
          { key: 'B', text: 'Menyuruh warga lain membantunya', score: 2 },
          { key: 'C', text: 'Menjelaskan dari jauh', score: 3 },
          { key: 'D', text: 'Membimbingnya dengan ramah sampai mendapatkan nomor antrean', score: 5 },
          { key: 'E', text: 'Meminta loket manual melayaninya', score: 4 },
        ],
        correct_answer: 'D',
        discussion_text: 'Pelayanan prima mengutamakan keramahan dan kepedulian terhadap kelompok rentan.',
      }
    ];

    const savedPkg = await saveQuestionPackageWithQuestions(newPkg, newQuestions);
    expect(savedPkg.id).toBeDefined();
    expect(savedPkg.questions?.length).toBe(2);

    const refreshed = await getQuestionPackages();
    expect(refreshed.some((p) => p.title === 'Paket Simulasi Mandiri 2024')).toBe(true);
  });

  it('Journey Step 3 & 4: CAT Simulation Run, Passing Grade Determination, and Result Logging', async () => {
    const mockPkg: QuestionPackage = {
      id: 'pkg-cat-standard',
      title: 'Simulasi Lengkap SKD CPNS 2024',
      category: 'SKD',
      passing_grade_twk: 65,
      passing_grade_tiu: 80,
      passing_grade_tkp: 166,
      time_limit_minutes: 100,
      total_questions: 3,
      questions: [
        {
          id: 'q-twk-1',
          package_id: 'pkg-cat-standard',
          question_number: 1,
          category: 'TWK',
          subtopic: 'Pancasila',
          text: 'Soal TWK 1',
          options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
          correct_answer: 'A',
        },
        {
          id: 'q-tiu-1',
          package_id: 'pkg-cat-standard',
          question_number: 2,
          category: 'TIU',
          subtopic: 'Analogi',
          text: 'Soal TIU 1',
          options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
          correct_answer: 'A',
        },
        {
          id: 'q-tkp-1',
          package_id: 'pkg-cat-standard',
          question_number: 3,
          category: 'TKP',
          subtopic: 'Jejaring Kerja',
          text: 'Soal TKP 1',
          options: [
            { key: 'A', text: 'A', score: 5 },
            { key: 'B', text: 'B', score: 3 },
          ],
          correct_answer: 'A',
        }
      ]
    };

    const userAnswers: Record<string, string> = {
      'q-twk-1': 'A', // Correct (5 pts)
      'q-tiu-1': 'B', // Incorrect (0 pts)
      'q-tkp-1': 'A', // 5 pts
    };

    const uncertainAnswers: Record<string, boolean> = {
      'q-tiu-1': true,
    };

    const scoreResult = calculateExamScore({
      pkg: mockPkg,
      userAnswers,
      uncertainAnswers,
      timeSpentSeconds: 3600,
    });

    expect(scoreResult.scoreTwk).toBe(5);
    expect(scoreResult.scoreTiu).toBe(0);
    expect(scoreResult.scoreTkp).toBe(5);
    expect(scoreResult.totalScore).toBe(10);
    expect(scoreResult.isPassed).toBe(false);

    const saved = await saveExamResult({
      package_id: mockPkg.id,
      package_title: mockPkg.title,
      category: mockPkg.category,
      total_score: scoreResult.totalScore,
      score_twk: scoreResult.scoreTwk,
      score_tiu: scoreResult.scoreTiu,
      score_tkp: scoreResult.scoreTkp,
      is_passed: scoreResult.isPassed,
      time_spent_seconds: 3600,
      user_answers: userAnswers,
      completed_at: new Date().toISOString(),
      breakdown: { weak_subtopics: [] },
    });

    expect(saved.id).toBeDefined();
    const history = await getExamResults();
    expect(history.length).toBeGreaterThan(0);
    expect(history[0].total_score).toBe(10);
  });

  it('Journey Step 5: Mistake Bank Auto-Population & Remediation', async () => {
    const mockQuestion: Question = {
      id: 'q-tiu-wrong-1',
      package_id: 'pkg-cat-standard',
      question_number: 1,
      category: 'TIU',
      subtopic: 'Silogisme',
      text: 'Semua A adalah B. Semua B adalah C.',
      options: [{ key: 'A', text: 'Semua A adalah C' }, { key: 'B', text: 'Salah' }],
      correct_answer: 'A',
      discussion_text: 'Kesimpulannya semua A adalah C.',
    };

    await recordMistakes([
      {
        question: mockQuestion,
        userAnswer: 'B',
      }
    ]);

    const mistakes = await getMistakeBank();
    expect(mistakes.length).toBeGreaterThan(0);
    const target = mistakes.find((m) => m.question_id === 'q-tiu-wrong-1');
    expect(target).toBeDefined();
    expect(target?.is_resolved).toBe(false);

    if (target) {
      await resolveMistakeItem(target.id);
      const updatedMistakes = await getMistakeBank();
      const updatedTarget = updatedMistakes.find((m) => m.id === target.id);
      expect(updatedTarget?.is_resolved).toBe(true);
    }
  });

  it('Journey Step 6: Spaced Repetition (SM-2) Flashcard Workflow', async () => {
    // 1. Create a flashcard deck
    const createdDeck = await createFlashcardDeck(
      {
        title: 'SKB Statistisi BPS — Metodologi Survei',
        category: 'SKB',
        description: 'Flashcard uji hafalan statistik dan regulasi BPS',
        total_cards: 1,
        mastery_percentage: 0,
      },
      [
        {
          front_text: 'Setiap berapa tahun Sensus Penduduk dilaksanakan sesuai UU No. 16 Tahun 1997?',
          back_text: 'Minimal 10 tahun sekali pada tahun yang berakhiran angka nol.',
        } as any
      ]
    );

    expect(createdDeck.id).toBeDefined();
    expect(createdDeck.cards.length).toBe(1);

    const activeCard = createdDeck.cards[0];

    // 2. SM-2 Spaced Repetition calculation
    const { updatedCard: nextSM2, updatedDeckMasteryPercentage } = calculateSM2(
      activeCard,
      'MUDAH',
      createdDeck.cards
    );
    expect(nextSM2.repetitions).toBe(1);
    expect(nextSM2.interval_days).toBeGreaterThanOrEqual(1);
    expect(nextSM2.ease_factor).toBeGreaterThanOrEqual(1.3);
    expect(updatedDeckMasteryPercentage).toBeGreaterThanOrEqual(0);

    // 3. Update rating in persistent storage
    await updateFlashcardRating(createdDeck.id, activeCard.id, 'MUDAH');
    const updatedDecks = await getFlashcardDecks();
    const updatedDeck = updatedDecks.find((d) => d.id === createdDeck.id);
    const updatedCard = updatedDeck?.cards.find((c) => c.id === activeCard.id);
    expect(updatedCard?.repetitions).toBe(1);
  });

  it('Journey Step 7: Duel Arena Simulation & MMR Mechanics', () => {
    const mockQuestions: Question[] = [
      {
        id: 'q-duel-1',
        package_id: 'pkg-1',
        question_number: 1,
        category: 'TWK',
        subtopic: 'Sejarah',
        text: 'BPUPKI dibentuk pada tanggal...',
        options: [
          { key: 'A', text: '1 Maret 1945' },
          { key: 'B', text: '1 Juni 1945' },
        ],
        correct_answer: 'A',
      }
    ];

    const duelSession = createDuelSession({
      mode: 'BOT',
      playerName: 'Peserta Tangguh',
      playerAvatar: 'bolt',
      botDifficulty: 'MEDIUM',
      questions: mockQuestions,
      category: 'TWK',
      packageTitle: 'Duel Sejarah',
    });

    expect(duelSession.status).toBe('IN_GAME');
    expect(duelSession.totalRounds).toBe(1);

    const score = calculateDuelScore({
      isCorrect: true,
      category: 'TWK',
      timeTaken: 4,
      timeLimit: 18,
      currentStreak: 0,
      doubleScoreActive: false,
    });
    expect(score.points).toBeGreaterThan(0);

    const botResp = simulateBotResponse({
      question: mockQuestions[0],
      difficulty: 'MEDIUM',
      timeLimit: 18,
      isFrozen: false,
    });
    expect(botResp.selectedAnswer).toBeDefined();
    expect(typeof botResp.isCorrect).toBe('boolean');
  });

  it('Journey Step 8: Image Optimization & Canvas WebP Conversion', async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 300;

    // Mock toBlob for jsdom
    canvas.toBlob = (callback: BlobCallback, type = 'image/webp') => {
      const mockBlob = new Blob(['mock-image-binary-data'], { type });
      callback(mockBlob);
    };
    canvas.toDataURL = () => 'data:image/webp;base64,mockwebpdata';

    const compressed = await compressCanvas(canvas, { quality: 0.85 });
    expect(compressed.blob).toBeDefined();
    expect(compressed.sizeBytes).toBeGreaterThan(0);
    expect(compressed.width).toBe(400);
    expect(compressed.height).toBe(300);
  });
});
