import crypto from 'node:crypto';
import type {
  AnswerRecord,
  CompetitiveMode,
  PublicQuestion,
  TopicId,
} from '../../types/game.js';
import { ALL_QUESTIONS, QUESTION_BY_ID, getQuestionsByTopics } from '../../data/questions/index.js';
import { getDefaultEnabledTopics } from '../../data/topics.js';
import {
  calculateQuestionPoints,
  computeTopicBreakdown,
  permuteOptions,
  sanitizeNickname,
  selectMahayuddhQuestions,
  shuffleWithRng,
  createSeededRng,
  toPublicQuestion,
} from '../scoring.js';

// Signing secret read from env with safe ephemeral fallback for local dev/preview
const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  const secret = process.env.SESSION_SIGNING_SECRET;
  if (secret && secret.length >= 32) return secret;
  // Never use a database credential for another purpose or issue tokens with
  // a per-instance secret on a serverless deployment.
  if (process.env.VERCEL || process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SESSION_SIGNING_SECRET must contain at least 32 characters');
  }
  return EPHEMERAL_DEV_SECRET;
}

export const COUNTDOWN_MS = 2800;
export const TIMED_ROUND_MS = 60_000;
export const TIME_GRACE_MS = 8000;

export interface SessionPayload {
  sid: string;
  mode: CompetitiveMode;
  issuedAt: number;
  expiresAt: number;
  seed: number;
  questionIds: string[];
}

export interface SubmittedAnswerInput {
  questionId: string;
  selectedIndex: number; // Index in the permuted options array (0-3)
}

export interface VerifiedSubmission {
  sessionId: string;
  mode: CompetitiveMode;
  nickname: string;
  score: number;
  correctCount: number;
  incorrectCount: number;
  totalCount: number;
  accuracy: number;
  highestStreak: number;
  timeTakenMs: number;
  answers: AnswerRecord[];
  topicBreakdown: ReturnType<typeof computeTopicBreakdown>;
}

const MAX_TIME_MS: Record<CompetitiveMode, number> = {
  mahayuddh: 10 * 60 * 1000, // 10 minutes
  timeChallenge: COUNTDOWN_MS + TIMED_ROUND_MS + TIME_GRACE_MS,
};

const MIN_MS_PER_QUESTION = 350;

// In-memory replay protection (backed additionally by PostgreSQL UNIQUE(session_id) when Supabase is connected)
const usedSessionIds = new Map<string, number>();

// Simple per-IP rate limiting (sliding 60s window)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function cleanupMemoryStores(now: number) {
  for (const [sid, exp] of usedSessionIds.entries()) {
    if (exp < now) usedSessionIds.delete(sid);
  }
  for (const [key, bucket] of rateBuckets.entries()) {
    if (bucket.resetAt < now) rateBuckets.delete(key);
  }
}

export function checkRateLimit(identifier: string, limitPerMinute = 30): boolean {
  const now = Date.now();
  cleanupMemoryStores(now);
  const key = identifier || 'unknown';
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt < now) {
    if (rateBuckets.size >= 10_000) return false;
    rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (existing.count >= limitPerMinute) {
    return false;
  }
  existing.count += 1;
  return true;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signData(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createSessionToken(payload: SessionPayload): string {
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = signData(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || typeof token !== 'string' || token.length > 8192) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = signData(encoded);

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as SessionPayload;
    if (!parsed.sid || !parsed.mode || !Array.isArray(parsed.questionIds)) return null;
    if (!Number.isSafeInteger(parsed.issuedAt) || !Number.isSafeInteger(parsed.expiresAt) ||
        !Number.isInteger(parsed.seed) || parsed.questionIds.length < 1 ||
        parsed.questionIds.length > 60 || new Set(parsed.questionIds).size !== parsed.questionIds.length) return null;
    if (parsed.mode !== 'mahayuddh' && parsed.mode !== 'timeChallenge') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createCompetitiveSession(
  mode: CompetitiveMode,
  enabledTopicIds?: TopicId[],
): {
  sessionId: string;
  sessionToken: string;
  mode: CompetitiveMode;
  expiresAt: number;
  questions: PublicQuestion[];
} {
  const now = Date.now();
  const seed = crypto.randomBytes(4).readUInt32BE(0);
  const sid = crypto.randomUUID();

  const defaults = getDefaultEnabledTopics();
  let pool = ALL_QUESTIONS;
  if (Array.isArray(enabledTopicIds) && enabledTopicIds.length > 0) {
    const enabledMap = Object.keys(defaults).reduce(
      (acc, k) => {
        acc[k as TopicId] = enabledTopicIds.includes(k as TopicId);
        return acc;
      },
      {} as Record<TopicId, boolean>,
    );
    pool = getQuestionsByTopics(enabledMap);
  }

  const chosenQuestions =
    mode === 'mahayuddh'
      ? selectMahayuddhQuestions(pool, seed)
      : shuffleWithRng(pool, createSeededRng(seed)).slice(0, 60);

  const questionIds = chosenQuestions.map((q) => q.id);
  const expiresAt = now + MAX_TIME_MS[mode];

  const payload: SessionPayload = {
    sid,
    mode,
    issuedAt: now,
    expiresAt,
    seed,
    questionIds,
  };

  const sessionToken = createSessionToken(payload);
  const publicQuestions = chosenQuestions.map((q, idx) => toPublicQuestion(q, seed, idx));

  return {
    sessionId: sid,
    sessionToken,
    mode,
    expiresAt,
    questions: publicQuestions,
  };
}

export function markSessionUsedInMemory(sessionId: string, expiresAt: number): boolean {
  const now = Date.now();
  cleanupMemoryStores(now);
  if (usedSessionIds.has(sessionId)) return false;
  usedSessionIds.set(sessionId, expiresAt + 5 * 60 * 1000);
  return true;
}

export function verifyAndScoreSubmission(params: {
  sessionToken: string;
  nickname: string;
  answers: SubmittedAnswerInput[];
  clientReportedTimeMs?: number;
  checkReplay?: boolean;
}): { ok: true; data: VerifiedSubmission } | { ok: false; status: number; error: string } {
  const now = Date.now();

  const payload = verifySessionToken(params.sessionToken);
  if (!payload) {
    return { ok: false, status: 400, error: 'अमान्य या छेड़छाड़ किया गया सत्र टोकन।' };
  }

  if (now > payload.expiresAt) {
    return { ok: false, status: 400, error: 'यह खेल सत्र समाप्त हो चुका है। कृपया नया खेल शुरू करें।' };
  }

  const nameCheck = sanitizeNickname(params.nickname ?? '');
  if (!nameCheck.valid) {
    return { ok: false, status: 400, error: nameCheck.error || 'अमान्य उपनाम।' };
  }

  if (!Array.isArray(params.answers)) {
    return { ok: false, status: 400, error: 'उत्तर सूची अमान्य है।' };
  }

  if (payload.mode === 'mahayuddh' && params.answers.length !== payload.questionIds.length) {
    return { ok: false, status: 400, error: 'सभी प्रश्नों के उत्तर प्राप्त नहीं हुए।' };
  }

  if (payload.mode === 'timeChallenge' && params.answers.length > payload.questionIds.length) {
    return { ok: false, status: 400, error: 'अमान्य उत्तर संख्या।' };
  }

  const serverElapsedMs = Math.max(0, now - payload.issuedAt - COUNTDOWN_MS);
  const effectiveTimeMs =
    payload.mode === 'timeChallenge'
      ? Math.min(TIMED_ROUND_MS, Math.max(1000, serverElapsedMs))
      : Math.max(1000, serverElapsedMs);

  // Guard against impossibly fast automated submissions
  const answeredCount = params.answers.length;
  if (answeredCount > 0 && effectiveTimeMs < answeredCount * MIN_MS_PER_QUESTION) {
    return { ok: false, status: 400, error: 'सत्र समय अस्वाभाविक रूप से कम है।' };
  }
  if (payload.mode === 'timeChallenge' && answeredCount < payload.questionIds.length &&
      serverElapsedMs < TIMED_ROUND_MS - 1000) {
    return { ok: false, status: 400, error: 'समय चुनौती अभी पूरी नहीं हुई है।' };
  }

  // Enforce strict question ordering & prevent duplicates
  const answerRecords: AnswerRecord[] = [];
  let score = 0;
  let correctCount = 0;
  let currentStreak = 0;
  let highestStreak = 0;

  for (let i = 0; i < answeredCount; i += 1) {
    const submitted = params.answers[i];
    const expectedId = payload.questionIds[i];

    if (!submitted || submitted.questionId !== expectedId) {
      return { ok: false, status: 400, error: 'प्रश्नों का क्रम सत्र से मेल नहीं खाता।' };
    }

    if (
      typeof submitted.selectedIndex !== 'number' ||
      !Number.isInteger(submitted.selectedIndex) ||
      submitted.selectedIndex < 0 ||
      submitted.selectedIndex > 3
    ) {
      return { ok: false, status: 400, error: 'अमान्य विकल्प चयन।' };
    }

    const originalQuestion = QUESTION_BY_ID[expectedId];
    if (!originalQuestion) {
      return { ok: false, status: 400, error: 'प्रश्न बैंक में प्रश्न नहीं मिला।' };
    }

    const permuted = permuteOptions(originalQuestion, payload.seed, i);
    const isCorrect = submitted.selectedIndex === permuted.correctIndex;

    if (isCorrect) {
      correctCount += 1;
      currentStreak += 1;
      highestStreak = Math.max(highestStreak, currentStreak);
    } else {
      currentStreak = 0;
    }

    const { points, multiplier } = calculateQuestionPoints(
      originalQuestion.difficulty,
      currentStreak,
      isCorrect,
    );
    score += points;

    answerRecords.push({
      questionId: originalQuestion.id,
      topic: originalQuestion.topic,
      difficulty: originalQuestion.difficulty,
      prompt: originalQuestion.prompt,
      selectedOption: permuted.options[submitted.selectedIndex],
      correctOption: permuted.options[permuted.correctIndex],
      isCorrect,
      pointsEarned: points,
      streakAtAnswer: currentStreak,
      multiplierAtAnswer: multiplier,
      explanation: originalQuestion.explanation,
    });
  }

  // Final impossible-score sanity check
  const maxTheoreticalScore = payload.questionIds
    .slice(0, answeredCount)
    .reduce((sum, id) => {
      const q = QUESTION_BY_ID[id];
      const base = q?.difficulty === 'hard' ? 200 : q?.difficulty === 'medium' ? 150 : 100;
      return sum + base * 2;
    }, 0);

  if (score > maxTheoreticalScore) {
    return { ok: false, status: 400, error: 'अमान्य स्कोर गणना।' };
  }

  if (params.checkReplay !== false) {
    const fresh = markSessionUsedInMemory(payload.sid, payload.expiresAt);
    if (!fresh) {
      return { ok: false, status: 409, error: 'यह सत्र पहले ही सबमिट किया जा चुका है।' };
    }
  }

  const incorrectCount = answeredCount - correctCount;
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return {
    ok: true,
    data: {
      sessionId: payload.sid,
      mode: payload.mode,
      nickname: nameCheck.nickname,
      score,
      correctCount,
      incorrectCount,
      totalCount: answeredCount,
      accuracy,
      highestStreak,
      timeTakenMs: effectiveTimeMs,
      answers: answerRecords,
      topicBreakdown: computeTopicBreakdown(answerRecords),
    },
  };
}

