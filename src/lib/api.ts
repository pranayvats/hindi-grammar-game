import type {
  CompetitiveMode,
  LeaderboardResponse,
  PublicQuestion,
  TopicId,
  AnswerRecord,
  TopicPerformance,
} from '../types/game';

export interface StartSessionResponse {
  sessionId: string;
  sessionToken: string;
  mode: CompetitiveMode;
  expiresAt: number;
  questions: PublicQuestion[];
  supabaseConnected: boolean;
}

export interface SubmitMatchResponse {
  verified: boolean;
  savedToLeaderboard: boolean;
  leaderboardRank: number | null;
  statusMessage: string | null;
  score: number;
  correctCount: number;
  incorrectCount: number;
  totalCount: number;
  accuracy: number;
  highestStreak: number;
  timeTakenMs: number;
  answers: AnswerRecord[];
  topicBreakdown: TopicPerformance[];
}

export async function startCompetitiveSession(
  mode: CompetitiveMode,
  enabledTopicIds: TopicId[],
): Promise<StartSessionResponse | null> {
  try {
    if (new Set(enabledTopicIds).size !== 13) return null;
    const res = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, enabledTopicIds }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as StartSessionResponse;
    if (!data || typeof data.sessionToken !== 'string' || !Array.isArray(data.questions) ||
        !data.questions.length || data.mode !== mode) return null;
    return data;
  } catch {
    return null;
  }
}

export async function submitCompetitiveSession(params: {
  sessionToken: string;
  nickname: string;
  answers: Array<{ questionId: string; selectedIndex: number }>;
  clientReportedTimeMs?: number;
}): Promise<{ ok: true; data: SubmitMatchResponse } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: AbortSignal.timeout(10000),
    });
    const body = (await res.json()) as SubmitMatchResponse & { error?: string };
    if (!res.ok) {
      return { ok: false, error: body.error || 'स्कोर सत्यापित करने में त्रुटि हुई।' };
    }
    return { ok: true, data: body };
  } catch {
    return {
      ok: false,
      error: 'सर्वर से संपर्क नहीं हो सका। परिणाम केवल स्थानीय रूप से सहेजा गया।',
    };
  }
}

export async function fetchLeaderboard(
  mode: CompetitiveMode,
  range: 'today' | 'all',
): Promise<LeaderboardResponse> {
  try {
    const url = `/api/leaderboard?mode=${encodeURIComponent(mode)}&range=${encodeURIComponent(range)}`;
    const res = await fetch(url, { method: 'GET', cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      return {
        available: false,
        reason: 'लीडरबोर्ड सेवा अभी उपलब्ध नहीं है।',
        entries: [],
        mode,
        range,
      };
    }
    return (await res.json()) as LeaderboardResponse;
  } catch {
    return {
      available: false,
      reason: 'ऑनलाइन लीडरबोर्ड सर्वर से संपर्क नहीं हो सका। स्थानीय अभ्यास चालू है।',
      entries: [],
      mode,
      range,
    };
  }
}

