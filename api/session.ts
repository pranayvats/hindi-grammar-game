import type { Request, Response } from 'express';
import {
  checkRateLimit,
  createCompetitiveSession,
} from '../src/lib/server/sessionEngine';
import { isSupabaseConfigured } from '../src/lib/server/supabaseAdmin';
import type { CompetitiveMode, TopicId } from '../src/types/game';
import { TOPICS } from '../src/data/topics';

const VALID_TOPIC_IDS = new Set<string>(TOPICS.map((t) => t.id));

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'केवल POST अनुरोध अनुमत है।' });
  }

  const clientIp =
    (typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : req.socket?.remoteAddress) || 'unknown';

  if (!checkRateLimit(`session:${clientIp}`, 25)) {
    return res.status(429).json({ error: 'बहुत अधिक अनुरोध। कृपया एक मिनट बाद प्रयास करें।' });
  }

  const body = (req.body ?? {}) as { mode?: unknown; enabledTopicIds?: unknown };
  const mode = body.mode;
  if (mode !== 'mahayuddh' && mode !== 'timeChallenge') {
    return res.status(400).json({ error: 'अमान्य खेल मोड।' });
  }

  let enabledTopicIds: TopicId[] | undefined;
  if (Array.isArray(body.enabledTopicIds)) {
    enabledTopicIds = body.enabledTopicIds.filter(
      (id): id is TopicId => typeof id === 'string' && VALID_TOPIC_IDS.has(id),
    );
  }

  const session = createCompetitiveSession(mode as CompetitiveMode, enabledTopicIds);
  return res.status(200).json({
    ...session,
    supabaseConnected: isSupabaseConfigured(),
  });
}
