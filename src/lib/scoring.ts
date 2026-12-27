import type {
  Difficulty,
  GrammarQuestion,
  PublicQuestion,
  TopicId,
  TopicPerformance,
  AnswerRecord,
} from '../types/game.js';
import { TOPIC_MAP } from '../data/topics.js';

export const BASE_POINTS: Record<Difficulty, number> = {
  easy: 100,
  medium: 150,
  hard: 200,
};

export const STREAK_TIERS = [
  { threshold: 10, multiplier: 2, label: '2×' },
  { threshold: 5, multiplier: 1.5, label: '1.5×' },
  { threshold: 3, multiplier: 1.25, label: '1.25×' },
] as const;

export function getMultiplierForStreak(consecutiveCorrect: number): number {
  if (consecutiveCorrect >= 10) return 2;
  if (consecutiveCorrect >= 5) return 1.5;
  if (consecutiveCorrect >= 3) return 1.25;
  return 1;
}

export function calculateQuestionPoints(
  difficulty: Difficulty,
  consecutiveCorrectAfterAnswer: number,
  isCorrect: boolean,
): { points: number; multiplier: number } {
  if (!isCorrect) {
    return { points: 0, multiplier: 1 };
  }
  const multiplier = getMultiplierForStreak(consecutiveCorrectAfterAnswer);
  const points = Math.round(BASE_POINTS[difficulty] * multiplier);
  return { points, multiplier };
}

/** Deterministic seeded PRNG (Mulberry32) so server and client can share option permutation order from a seed */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function shuffleRandom<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Permute the 4 answer options deterministically from a seed and question index,
 * returning both the permuted options and the new index of the correct answer.
 */
export function permuteOptions(
  question: GrammarQuestion,
  seed: number,
  saltIndex: number,
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const rng = createSeededRng((seed ^ Math.imul(saltIndex + 1, 2654435761)) >>> 0);
  const indices = shuffleWithRng([0, 1, 2, 3], rng);
  const options = indices.map((idx) => question.options[idx]) as [string, string, string, string];
  const newCorrect = indices.indexOf(question.correctIndex) as 0 | 1 | 2 | 3;
  return { options, correctIndex: newCorrect };
}

export function toPublicQuestion(
  question: GrammarQuestion,
  seed: number,
  saltIndex: number,
): PublicQuestion {
  const { options } = permuteOptions(question, seed, saltIndex);
  return {
    id: question.id,
    topic: question.topic,
    difficulty: question.difficulty,
    prompt: question.prompt,
    options,
  };
}

/**
 * Build a 15-question Mahayuddh match:
 * 5 easy, 5 medium, 5 hard in ascending difficulty order.
 */
export function selectMahayuddhQuestions(
  pool: GrammarQuestion[],
  seed?: number,
): GrammarQuestion[] {
  const rng = seed !== undefined ? createSeededRng(seed) : Math.random;
  const byDiff = {
    easy: shuffleWithRng(
      pool.filter((q) => q.difficulty === 'easy'),
      rng,
    ),
    medium: shuffleWithRng(
      pool.filter((q) => q.difficulty === 'medium'),
      rng,
    ),
    hard: shuffleWithRng(
      pool.filter((q) => q.difficulty === 'hard'),
      rng,
    ),
  };

  const selected: GrammarQuestion[] = [
    ...byDiff.easy.slice(0, 5),
    ...byDiff.medium.slice(0, 5),
    ...byDiff.hard.slice(0, 5),
  ];

  // If user disabled too many topics and one tier has < 5 questions, fill remaining from pool
  if (selected.length < 15) {
    const usedIds = new Set(selected.map((q) => q.id));
    const extras = shuffleWithRng(
      pool.filter((q) => !usedIds.has(q.id)),
      rng,
    );
    for (const q of extras) {
      if (selected.length >= 15) break;
      selected.push(q);
    }
  }

  const order = { easy: 0, medium: 1, hard: 2 };
  return selected.sort((a, b) => order[a.difficulty] - order[b.difficulty]);
}

export function computeTopicBreakdown(answers: AnswerRecord[]): TopicPerformance[] {
  const map = new Map<TopicId, { total: number; correct: number }>();
  for (const ans of answers) {
    const cur = map.get(ans.topic) ?? { total: 0, correct: 0 };
    cur.total += 1;
    if (ans.isCorrect) cur.correct += 1;
    map.set(ans.topic, cur);
  }
  return Array.from(map.entries())
    .map(([topic, stat]) => ({
      topic,
      name: TOPIC_MAP[topic]?.name ?? topic,
      total: stat.total,
      correct: stat.correct,
      accuracy: stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs} सेकंड`;
  return `${mins}:${secs.toString().padStart(2, '0')} मिनट`;
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function sanitizeNickname(raw: string): { valid: boolean; nickname: string; error?: string } {
  const cleaned = raw
    .normalize('NFC')
    // Strip control chars and HTML angle brackets
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length < 2) {
    return {
      valid: false,
      nickname: cleaned,
      error: 'उपनाम कम से कम 2 अक्षरों का होना चाहिए।',
    };
  }
  if (cleaned.length > 20) {
    return {
      valid: false,
      nickname: cleaned.slice(0, 20),
      error: 'उपनाम अधिकतम 20 अक्षरों का हो सकता है।',
    };
  }

  // Allow Devanagari (\u0900-\u097F), basic Latin letters, digits, space, hyphen, underscore
  const allowedPattern = /^[\u0900-\u097FA-Za-z0-9 _-]+$/;
  if (!allowedPattern.test(cleaned)) {
    return {
      valid: false,
      nickname: cleaned,
      error: 'उपनाम में केवल हिंदी/अंग्रेज़ी अक्षर, अंक और स्पेस अनुमत हैं।',
    };
  }

  const lower = cleaned.toLowerCase();
  const blockedWords = ['admin', 'moderator', 'system', 'null', 'undefined'];
  // A nickname should not contain phone-like digit sequences or be just digits.
  const digits = cleaned.replace(/[^0-9०-९]/g, '');
  if (blockedWords.some((w) => lower === w) || digits.length >= 7 ||
      !/[A-Za-z\u0900-\u0963\u0970-\u097F]/.test(cleaned)) {
    return {
      valid: false,
      nickname: cleaned,
      error: 'कृपया कोई दूसरा उपनाम चुनें।',
    };
  }

  return { valid: true, nickname: cleaned };
}

