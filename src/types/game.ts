export type TopicId =
  | 'sangya'
  | 'sarvanam'
  | 'visheshan'
  | 'kriya'
  | 'kaal'
  | 'lingVachan'
  | 'paryayvachi'
  | 'vilom'
  | 'muhavare'
  | 'upsargPratyay'
  | 'sandhi'
  | 'samas'
  | 'vakyaShuddhi';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type GameMode =
  | 'practice'
  | 'mahayuddh'
  | 'timeChallenge'
  | 'wordMatching'
  | 'sentenceFix';

export type CompetitiveMode = 'mahayuddh' | 'timeChallenge';

export type ScreenRoute =
  | 'home'
  | 'practice'
  | 'mahayuddh'
  | 'timeChallenge'
  | 'wordMatching'
  | 'sentenceFix'
  | 'leaderboard'
  | 'achievements'
  | 'results';

export interface TopicMeta {
  id: TopicId;
  name: string;
  description: string;
  enabledByDefault: boolean;
}

export interface GrammarQuestion {
  id: string;
  topic: TopicId;
  difficulty: Difficulty;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  /** Optional fields used by वाक्य सुधार mode to highlight corrected segments */
  incorrectSentence?: string;
  correctedSegment?: string;
  originalWrongSegment?: string;
}

/** Public question shape sent to client during competitive sessions (no correctIndex or explanation) */
export interface PublicQuestion {
  id: string;
  topic: TopicId;
  difficulty: Difficulty;
  prompt: string;
  options: [string, string, string, string];
}

export type MatchingCategory = 'paryayvachi' | 'vilom' | 'muhavare';

export interface MatchingPair {
  id: string;
  category: MatchingCategory;
  left: string;
  right: string;
  explanation: string;
}

export interface AnswerRecord {
  questionId: string;
  topic: TopicId;
  difficulty: Difficulty;
  prompt: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
  pointsEarned: number;
  streakAtAnswer: number;
  multiplierAtAnswer: number;
  explanation: string;
  timeMs?: number;
}

export interface TopicPerformance {
  topic: TopicId;
  name: string;
  total: number;
  correct: number;
  accuracy: number;
}

export interface MatchResult {
  mode: GameMode;
  score: number;
  correctCount: number;
  incorrectCount: number;
  totalCount: number;
  accuracy: number;
  highestStreak: number;
  timeTakenMs: number;
  isNewPersonalBest: boolean;
  previousPersonalBest: number;
  leaderboardRank: number | null;
  leaderboardSubmitted: boolean;
  leaderboardStatusMessage: string | null;
  topicBreakdown: TopicPerformance[];
  answers: AnswerRecord[];
  unlockedAchievements: AchievementId[];
  completedAt: string;
  isServerValidated: boolean;
}

export type AchievementId =
  | 'vyakaran_visheshagya'
  | 'shabd_samrat'
  | 'samay_vijeta'
  | 'ajey_khiladi'
  | 'abhyas_veer'
  | 'shat_pratishat';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  criteriaText: string;
  icon: 'Award' | 'BookOpen' | 'Timer' | 'Flame' | 'Target' | 'Crown';
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  nickname: string;
  mode: CompetitiveMode;
  score: number;
  correct_count: number;
  total_count: number;
  accuracy: number;
  time_taken_ms: number;
  created_at: string;
  isCurrentPlayer?: boolean;
}

export interface LeaderboardResponse {
  available: boolean;
  reason?: string;
  entries: LeaderboardEntry[];
  mode: CompetitiveMode;
  range: 'today' | 'all';
}

export interface PlayerProgress {
  nickname: string;
  soundEnabled: boolean;
  soundVolume: number;
  enabledTopics: Record<TopicId, boolean>;
  personalBests: Record<GameMode, number>;
  unlockedAchievements: Partial<Record<AchievementId, string>>;
  stats: {
    totalQuestionsAnswered: number;
    totalCorrect: number;
    practiceQuestionsAnswered: number;
    mahayuddhMatchesPlayed: number;
    timeChallengeBestCorrect: number;
    wordMatchingCompleted: number;
    bestStreakEver: number;
    hasHundredPercentMatch: boolean;
    topicsMastered: Partial<Record<TopicId, { answered: number; correct: number }>>;
  };
}
