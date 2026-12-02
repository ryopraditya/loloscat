// TypeScript definitions for LolosCAT

export type ExamCategory = 'SKD' | 'SKB' | 'DRILL' | 'CUSTOM' | 'TRYOUT' | 'TWK' | 'TIU' | 'TKP';
export type QuestionCategory = 'TWK' | 'TIU' | 'TKP' | 'SKB';

export interface QuestionOption {
  key: string; // 'A', 'B', 'C', 'D', 'E'
  text: string;
  score?: number; // 1-5 for TKP, or 5/0 for TWK/TIU
}

export interface Question {
  id: string;
  package_id?: string;
  question_number?: number;
  category: QuestionCategory;
  subtopic?: string;
  text: string;
  image_url?: string | null;
  options: QuestionOption[];
  correct_answer: string; // 'A', 'B', 'C', 'D', 'E'
  discussion_text?: string;
  discussion_image_url?: string | null;
  tags?: string[];
  created_at?: string;
}

export interface SubtopicStat {
  name: string;
  category: QuestionCategory | string;
  accuracy: number;
  total?: number;
  correct?: number;
  wrong?: number;
}

export interface QuestionPackage {
  id: string;
  user_id?: string;
  title: string;
  category: ExamCategory;
  formation?: string;
  description?: string;
  total_questions: number;
  time_limit_minutes: number; // default 110
  passing_grade_twk?: number; // default 65
  passing_grade_tiu?: number; // default 80
  passing_grade_tkp?: number; // default 166
  is_public?: boolean;
  is_featured?: boolean;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  event_starts_at?: string | null;
  event_ends_at?: string | null;
  created_at?: string;
  questions?: Question[];
}

export type ExamMode = 'RANKED' | 'FLEXIBLE';

export interface AntiCheatEvent {
  type: 'TAB_SWITCH' | 'FULLSCREEN_EXIT' | 'COPY_ATTEMPT' | 'PAUSED' | 'SPEED_ANOMALY';
  timestamp: string;
  detail: string;
}

export interface AntiCheatState {
  mode: ExamMode;
  wasFullscreenStarted: boolean;
  tabSwitchCount: number;
  fullscreenExitCount: number;
  copyAttemptCount: number;
  pauseCount: number;
  events: AntiCheatEvent[];
}

export interface AntiCheatReport {
  mode: ExamMode;
  verified: boolean;
  leaderboardEligible: boolean;
  integrityScore: number;
  tabSwitchCount: number;
  fullscreenExitCount: number;
  copyAttemptCount: number;
  pauseCount: number;
  avgSecondsPerQuestion: number;
  disqualifiedReasons: string[];
  badgeLabel: string;
}

export interface PausedExamSession {
  id: string;
  userId: string;
  packageId: string;
  packageMeta: Omit<QuestionPackage, 'questions'>;
  questions: Question[];
  currentIndex: number;
  userAnswers: Record<string, string>;
  uncertainAnswers: Record<string, boolean>;
  bookmarkedQuestions: Record<string, boolean>;
  timeLeftSeconds: number;
  examMode: ExamMode;
  antiCheatState: AntiCheatState;
  isPaused: boolean;
  updatedAt: string;
}

export interface ExamResult {
  id: string;
  user_id?: string;
  package_id?: string;
  package_title?: string;
  category?: ExamCategory;
  total_score: number;
  score_twk: number;
  score_tiu: number;
  score_tkp: number;
  is_passed: boolean;
  breakdown: {
    twk_correct?: number;
    twk_total?: number;
    tiu_correct?: number;
    tiu_total?: number;
    tkp_total?: number;
    total_twk_questions?: number;
    total_tiu_questions?: number;
    total_tkp_questions?: number;
    tkp_high_score?: number;
    weak_subtopics: SubtopicStat[];
    subtopic_performance?: Record<string, { category?: string; total: number; wrong: number }>;
    anticheat?: AntiCheatReport;
  };
  user_answers?: Record<string, string>; // { [question_id]: selected_option }
  uncertain_answers?: Record<string, boolean>; // { [question_id]: true }
  time_spent_seconds: number;
  total_questions?: number;
  correct_count?: number;
  wrong_count?: number;
  completed_at?: string;
  created_at?: string;
}

export type MistakeReason = 
  | 'MISREAD' 
  | 'CONCEPT_GAP' 
  | 'TIME_PRESSURE' 
  | 'CALCULATION_ERROR' 
  | 'CARELESS' 
  | 'OTHER';

export interface MistakeItem {
  id: string;
  user_id?: string;
  question_id: string;
  wrong_count: number;
  last_user_answer?: string;
  is_resolved: boolean;
  last_attempt_at?: string;
  created_at?: string;
  resolved_at?: string | null;
  notes?: string;
  mistake_reason?: MistakeReason;
  question?: Question;
}

export interface FlashcardDeck {
  id: string;
  user_id?: string;
  title: string;
  category?: string;
  description?: string;
  regulation_ref?: string;
  total_cards?: number;
  card_count?: number;
  mastery_percentage: number;
  is_public?: boolean;
  created_at?: string;
  cards?: Flashcard[];
}

export interface Flashcard {
  id: string;
  deck_id: string;
  front_text: string;
  back_text: string;
  explanation?: string;
  category?: string;
  mastery_level: number; // 0 (new) to 5 (mastered)
  interval_days: number;
  ease_factor: number;
  repetitions: number;
  last_reviewed_at?: string | null;
  next_review_at: string;
  created_at?: string;
}

export type UserRole = 'PESERTA' | 'ADMIN';

export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  role?: UserRole;
  auth_provider?: string;
  is_suspended?: boolean;
  suspended_reason?: string | null;
  selected_formation?: string;
  last_seen_at?: string;
  target_score?: number;
  created_at?: string;
}

export interface BackendConfig {
  baseUrl: string;
  publishableKey: string;
  bucketName: string;
  isConnected: boolean;
  provider: 'supabase' | 'local';
}

export interface AIConfig {
  provider: 'gemini' | 'groq';
  geminiApiKey: string;
  groqApiKey: string;
  model?: string;
  geminiModel: string;
  groqModel: string;
}

// -------------------------------------------------------------
// LEADERBOARD & RANKING
// -------------------------------------------------------------
export interface LeaderboardEntry {
  id: string;
  user_id?: string;
  user_name: string;
  user_avatar?: string;
  user_role?: UserRole;
  package_id?: string;
  package_title: string;
  category: ExamCategory;
  score_twk: number;
  score_tiu: number;
  score_tkp: number;
  total_score: number;
  is_passed: boolean;
  time_spent_seconds: number;
  completed_at: string;
  rank?: number;
  anticheat_verified?: boolean;
  integrity_score?: number;
  tab_switch_count?: number;
  fullscreen_exit_count?: number;
  pause_count?: number;
}

// -------------------------------------------------------------
// MULTIPLAYER DUEL QUIZ ARENA
// -------------------------------------------------------------
export type DuelPowerUpType = 
  | 'SHIELD' 
  | 'DOUBLE_SCORE' 
  | 'FIFTY_FIFTY' 
  | 'TIME_FREEZE' 
  | 'ICE_DEBUFF' 
  | 'AI_CLUE'
  | 'CLUE'
  | 'ELIMINATE_5050'
  | 'DOUBLE_POINTS'
  | 'FREEZE';

export interface DuelPowerUp {
  id: DuelPowerUpType;
  type?: DuelPowerUpType;
  name: string;
  icon: string;
  description: string;
  cooldown?: number; // in rounds
  usesLeft?: number;
  isUsed?: boolean;
}

export interface DuelPlayerAnswer {
  selected?: string;
  selectedKey?: string;
  isCorrect: boolean;
  timeTaken?: number;
  timeMs?: number;
  points?: number;
  scoreGained?: number;
}

export interface DuelPlayer {
  id: string;
  name: string;
  avatar: string;
  isBot: boolean;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  score: number;
  streak: number;
  maxStreak: number;
  shieldActive: boolean;
  isFrozen: boolean;
  doubleScoreActive: boolean;
  powerUps: DuelPowerUp[];
  answers: Record<number, DuelPlayerAnswer>;
  mmr?: number;
  isHost?: boolean;
  isReady?: boolean;
}

export interface DuelRound {
  roundNumber: number;
  question: Question;
  eliminatedOptions?: string[];
  clue?: string;
}

export interface DuelState {
  id: string;
  mode: 'BOT' | 'ROOM';
  roomCode?: string;
  packageTitle: string;
  category: ExamCategory | 'MIX';
  totalRounds: number;
  currentRoundIndex: number;
  timePerRound: number;
  player1: DuelPlayer;
  player2: DuelPlayer;
  rounds: DuelRound[];
  status: 'LOBBY' | 'IN_GAME' | 'ROUND_SUMMARY' | 'MATCH_OVER' | 'FINISHED';
  winner?: 'player1' | 'player2' | 'draw' | null;
}

// -------------------------------------------------------------
// ADMIN COMMAND CENTER & PLATFORM CONFIGURATION
// -------------------------------------------------------------
export interface FeatureFlags {
  guest_mode: boolean;
  duel_arena: boolean;
  ai_tutor: boolean;
  public_leaderboard: boolean;
  registration: boolean;
}

export interface AIGlobalConfig {
  defaultProvider: 'gemini' | 'groq';
  defaultGeminiModel: string;
  defaultGroqModel: string;
  systemPromptOverride: string;
}

export interface AppSettings {
  id: string;
  passing_grade_twk: number;
  passing_grade_tiu: number;
  passing_grade_tkp: number;
  passing_grade_skb_pct: number;
  default_skd_duration: number;
  default_skb_duration: number;
  maintenance_mode: boolean;
  maintenance_message: string;
  feature_flags: FeatureFlags;
  ai_global_config: AIGlobalConfig;
  active_season: string;
  updated_at?: string;
  updated_by?: string;
}

export type AnnouncementTone = 'info' | 'warning' | 'success';

export interface Announcement {
  id: string;
  title: string;
  message: string;
  tone: AnnouncementTone;
  cta_label?: string | null;
  cta_url?: string | null;
  is_active: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
  created_by?: string;
  created_at: string;
}

export type QuestionReportReason = 'KUNCI_SALAH' | 'TYPO' | 'RUMUS_RUSAK' | 'GAMBAR_ERROR' | 'LAINNYA';
export type QuestionReportStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED';

export interface QuestionReport {
  id: string;
  question_id: string;
  package_id?: string | null;
  question_preview?: string | null;
  reporter_id?: string | null;
  reporter_email?: string | null;
  reporter_name?: string | null;
  reason: QuestionReportReason;
  details?: string | null;
  status: QuestionReportStatus;
  admin_note?: string | null;
  resolved_at?: string | null;
  created_at: string;
}

export interface AdminAuditLog {
  id: string;
  admin_email: string;
  action: string;
  target_type?: string | null;
  target_id?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface ManagedUserRecord {
  id: string;
  email: string;
  full_name?: string | null;
  auth_provider: string;
  role: UserRole;
  selected_formation?: string | null;
  is_suspended: boolean;
  suspended_reason?: string | null;
  last_seen_at?: string | null;
  created_at: string;
  exam_count?: number;
  best_score?: number;
}

export interface DuelRoomRecord {
  id: string;
  room_code: string;
  category: string;
  package_title?: string | null;
  question_count: number;
  time_per_round: number;
  status: string;
  host_player?: { id?: string; name?: string } | null;
  guest_player?: { id?: string; name?: string } | null;
  updated_at: string;
  created_at: string;
}

export interface StorageAssetItem {
  name: string;
  path: string;
  publicUrl: string;
  size: number;
  updatedAt?: string;
  isOrphan?: boolean;
}

export interface BackendHealthStatus {
  supabaseReady: boolean;
  dbReachable: boolean;
  dbLatencyMs: number | null;
  authAuthenticated: boolean;
  authProvider: string | null;
  storageReachable: boolean;
  realtimeAvailable: boolean;
  tableCounts: {
    user_profiles: number | null;
    question_packages: number | null;
    questions: number | null;
    exam_results: number | null;
    leaderboard_entries: number | null;
    question_reports: number | null;
    duel_rooms: number | null;
  };
  checkedAt: string;
}

export interface ItemAnalysisEntry {
  question_id: string;
  category: string;
  subtopic: string;
  question_text: string;
  wrong_count: number;
  unresolved_count: number;
  has_issue: boolean;
  issue_notes: string[];
}

export interface ItemAnalysisSummary {
  totalQuestions: number;
  byCategory: Record<string, number>;
  hardestQuestions: ItemAnalysisEntry[];
  defectiveQuestions: {
    question_id: string;
    package_title: string;
    category: string;
    preview: string;
    issues: string[];
  }[];
  latexErrorCount: number;
}

export interface AdminSnapshotPayload {
  version: string;
  exportedAt: string;
  exportedBy: string;
  settings: AppSettings;
  announcements: Announcement[];
  formations: Array<{
    id: string;
    name: string;
    agency: string;
    examType: string;
    description: string;
    defaultDurationMinutes: number;
    clusters: string[];
    isDefault?: boolean;
    isActive?: boolean;
  }>;
  packages: QuestionPackage[];
  decks: FlashcardDeck[];
}
