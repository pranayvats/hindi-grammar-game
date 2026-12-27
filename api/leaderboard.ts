import type { Request, Response } from 'express';
import { allowRequest } from '../src/lib/server/rateLimit.js';
import { getSupabaseAdmin } from '../src/lib/server/supabaseAdmin.js';
import type { CompetitiveMode } from '../src/types/game.js';

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'केवल GET अनुरोध अनुमत है।' });
  }

  if (!await allowRequest(req, 'lb', 60)) {
    return res.status(429).json({ error: 'बहुत अधिक अनुरोध। कृपया थोड़ी देर बाद पुनः प्रयास करें।' });
  }

  const rawMode = req.query.mode;
  const rawRange = req.query.range;
  const mode: CompetitiveMode = rawMode === 'timeChallenge' ? 'timeChallenge' : 'mahayuddh';
  const range: 'today' | 'all' = rawRange === 'today' ? 'today' : 'all';

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(200).json({
      available: false,
      reason: 'ऑनलाइन रैंकिंग अभी उपलब्ध नहीं है। आप सभी खेल स्थानीय रूप से खेल सकते हैं।',
      entries: [],
      mode,
      range,
    });
  }

  let query = supabase
    .from('leaderboard_entries')
    .select('id, nickname, mode, score, correct_count, total_count, accuracy, time_taken_ms, created_at')
    .eq('mode', mode)
    .order('score', { ascending: false })
    .order('time_taken_ms', { ascending: true })
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .limit(50);

  if (range === 'today') {
    // School's local calendar day in India (UTC+05:30).
    const startOfToday = new Date(Date.now() + 330 * 60_000);
    startOfToday.setUTCHours(0, 0, 0, 0);
    query = query.gte('created_at', new Date(startOfToday.getTime() - 330 * 60_000).toISOString());
  }

  const { data, error } = await query;
  if (error) {
    return res.status(502).json({
      available: false,
      reason: 'ऑनलाइन लीडरबोर्ड डेटा लोड नहीं हो सका। कृपया बाद में प्रयास करें।',
      entries: [],
      mode,
      range,
    });
  }

  let rank = 0;
  const rows = data ?? [];
  const entries = rows.map((row, idx) => {
    const previous = rows[idx - 1];
    if (!previous || previous.score !== row.score || previous.time_taken_ms !== row.time_taken_ms) rank = idx + 1;
    return { ...row, rank };
  });

  return res.status(200).json({
    available: true,
    entries,
    mode,
    range,
  });
}

