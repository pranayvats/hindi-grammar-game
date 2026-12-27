import type { Request, Response } from 'express';
import { checkRateLimit } from '../src/lib/server/sessionEngine';
import { getSupabaseAdmin } from '../src/lib/server/supabaseAdmin';
import type { CompetitiveMode } from '../src/types/game';

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'public, max-age=15');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'केवल GET अनुरोध अनुमत है।' });
  }

  const clientIp =
    (typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : req.socket?.remoteAddress) || 'unknown';

  if (!checkRateLimit(`lb:${clientIp}`, 60)) {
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
      reason:
        'ऑनलाइन Supabase लीडरबोर्ड अभी कॉन्फ़िगर नहीं है। SUPABASE_URL और SUPABASE_SERVICE_ROLE_KEY सेट होने पर रैंकिंग दिखाई देगी।',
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
    .limit(50);

  if (range === 'today') {
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);
    query = query.gte('created_at', startOfToday.toISOString());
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

  const entries = (data ?? []).map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));

  return res.status(200).json({
    available: true,
    entries,
    mode,
    range,
  });
}
