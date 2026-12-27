import { createHmac } from 'node:crypto';
import type { Request } from 'express';
import { checkRateLimit } from './sessionEngine.js';
import { getSupabaseAdmin } from './supabaseAdmin.js';

export async function allowRequest(req: Request, scope: string, limit: number): Promise<boolean> {
  // Vercel sets x-vercel-forwarded-for; locally Express determines the peer.
  const forwarded = process.env.VERCEL ? req.headers['x-vercel-forwarded-for'] : undefined;
  const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket?.remoteAddress) || 'unknown';
  const localKey = scope + ':' + ip;
  if (!checkRateLimit(localKey, limit)) return false;
  try {
    const db = getSupabaseAdmin();
    const secret = process.env.SESSION_SIGNING_SECRET;
    if (!db) return true;
    if (!secret || secret.length < 32) return false;
    const bucket = scope + ':' + createHmac('sha256', secret).update(ip).digest('hex');
    const { data, error } = await db.rpc('consume_game_limit', { p_bucket: bucket, p_limit: limit });
    return !error && data === true;
  } catch {
    return false;
  }
}
