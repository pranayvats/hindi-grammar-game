import type { Request, Response } from 'express';
import {
  createCompetitiveSession,
} from '../src/lib/server/sessionEngine.js';
import { isSupabaseConfigured } from '../src/lib/server/supabaseAdmin.js';
import type { CompetitiveMode, TopicId } from '../src/types/game.js';
import { TOPICS } from '../src/data/topics.js';
import { allowRequest } from '../src/lib/server/rateLimit.js';

const VALID_TOPIC_IDS = new Set<string>(TOPICS.map((t) => t.id));

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'केवल POST अनुरोध अनुमत है।' });
  }

  if (!await allowRequest(req, 'session', 25)) {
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

  // All ranked players receive questions from the same syllabus. Custom topic
  // sets remain available locally and never share the competitive ranking.
  if (enabledTopicIds && new Set(enabledTopicIds).size !== VALID_TOPIC_IDS.size) {
    return res.status(422).json({ error: 'चुने हुए विषयों के साथ स्थानीय मुकाबला खेलें।' });
  }
  try {
    const session = createCompetitiveSession(mode as CompetitiveMode);
    return res.status(200).json({
      ...session,
      supabaseConnected: isSupabaseConfigured(),
    });
  } catch {
    return res.status(503).json({ error: 'ऑनलाइन सत्र अभी उपलब्ध नहीं है।' });
  }
}

