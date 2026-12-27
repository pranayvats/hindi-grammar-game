import type { Request, Response } from 'express';
import {
  verifyAndScoreSubmission,
  type SubmittedAnswerInput,
} from '../src/lib/server/sessionEngine.js';
import { getSupabaseAdmin } from '../src/lib/server/supabaseAdmin.js';
import { allowRequest } from '../src/lib/server/rateLimit.js';

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'केवल POST अनुरोध अनुमत है।' });
  }

  if (!await allowRequest(req, 'submit', 20)) {
    return res.status(429).json({ error: 'बहुत अधिक सबमिशन। कृपया थोड़ा प्रतीक्षा करें।' });
  }

  const body = (req.body ?? {}) as {
    sessionToken?: unknown;
    nickname?: unknown;
    answers?: unknown;
    clientReportedTimeMs?: unknown;
  };

  if (typeof body.sessionToken !== 'string' || body.sessionToken.length > 8192 ||
      typeof body.nickname !== 'string' || body.nickname.length > 80 ||
      !Array.isArray(body.answers) || body.answers.length > 60) {
    return res.status(400).json({ error: 'आवश्यक सत्र विवरण अधूरा है।' });
  }

  const supabase = getSupabaseAdmin();
  let verification: ReturnType<typeof verifyAndScoreSubmission>;
  try {
  verification = verifyAndScoreSubmission({
    sessionToken: body.sessionToken,
    nickname: body.nickname,
    answers: body.answers as SubmittedAnswerInput[],
    // PostgreSQL's unique constraint, not a serverless process map, is
    // authoritative. Failed database requests may be retried.
    checkReplay: !supabase,
  });
  } catch {
    return res.status(503).json({ error: 'सत्र सत्यापन अभी उपलब्ध नहीं है।' });
  }

  if (!verification.ok) {
    return res.status(verification.status).json({ error: verification.error });
  }

  const result = verification.data;
  if (!supabase || result.totalCount === 0) {
    return res.status(200).json({
      verified: true,
      savedToLeaderboard: false,
      leaderboardRank: null,
      statusMessage: result.totalCount === 0 ? 'रैंकिंग के लिए कम से कम एक उत्तर दें।' : 'ऑनलाइन लीडरबोर्ड अभी जुड़ा नहीं है। आपका स्कोर स्थानीय रूप से सहेजा गया।',
      ...result,
    });
  }

  // Insert verified server-calculated score using service-role key
  const { error: insertError } = await supabase.from('leaderboard_entries').insert({
    session_id: result.sessionId,
    nickname: result.nickname,
    mode: result.mode,
    score: result.score,
    correct_count: result.correctCount,
    total_count: result.totalCount,
    accuracy: result.accuracy,
    time_taken_ms: result.timeTakenMs,
  });

  if (insertError) {
    // Handle UNIQUE constraint replay attempt gracefully
    if (insertError.code === '23505') {
      return res.status(409).json({ error: 'यह सत्र पहले ही लीडरबोर्ड पर दर्ज हो चुका है।' });
    }
    return res.status(200).json({
      verified: true,
      savedToLeaderboard: false,
      leaderboardRank: null,
      statusMessage: 'लीडरबोर्ड में स्कोर सहेजने में समस्या आई। स्थानीय स्कोर सुरक्षित है।',
      ...result,
    });
  }

  // Compute rank among all entries for this mode
  const { count } = await supabase
    .from('leaderboard_entries')
    .select('id', { count: 'exact', head: true })
    .eq('mode', result.mode)
    .or(`score.gt.${result.score},and(score.eq.${result.score},time_taken_ms.lt.${result.timeTakenMs})`);

  const leaderboardRank = typeof count === 'number' ? count + 1 : null;

  return res.status(200).json({
    verified: true,
    savedToLeaderboard: true,
    leaderboardRank,
    statusMessage: 'आपका सत्यापित स्कोर ऑनलाइन लीडरबोर्ड पर दर्ज कर दिया गया है।',
    ...result,
  });
}

