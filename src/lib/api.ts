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
    const res = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, enabledTopicIds }),
    });
    if (!res.ok) return null;
    return (await res.json()) as StartSessionResponse;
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
    const res = await fetch(url, { method: 'GET' });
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
