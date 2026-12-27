-- व्याकरण महायुद्ध — Supabase PostgreSQL Leaderboard Schema
-- Run this migration in your Supabase SQL Editor or via Supabase CLI (`supabase db push`).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.leaderboard_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE,
  nickname TEXT NOT NULL CHECK (char_length(nickname) BETWEEN 2 AND 20),
  mode TEXT NOT NULL CHECK (mode IN ('mahayuddh', 'timeChallenge')),
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 24000),
  correct_count INTEGER NOT NULL CHECK (correct_count >= 0 AND correct_count <= 60),
  total_count INTEGER NOT NULL CHECK (total_count >= 1 AND total_count <= 60),
  accuracy SMALLINT NOT NULL CHECK (accuracy BETWEEN 0 AND 100),
  time_taken_ms INTEGER NOT NULL CHECK (time_taken_ms >= 1000 AND time_taken_ms <= 600000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT valid_correct_count CHECK (correct_count <= total_count)
);

-- Indexes for fast Today & All-Time leaderboard queries
CREATE INDEX IF NOT EXISTS idx_leaderboard_mode_score
  ON public.leaderboard_entries (mode, score DESC, time_taken_ms ASC);

CREATE INDEX IF NOT EXISTS idx_leaderboard_mode_created_score
  ON public.leaderboard_entries (mode, created_at DESC, score DESC, time_taken_ms ASC);

-- Enable Row Level Security (mandatory)
ALTER TABLE public.leaderboard_entries ENABLE ROW LEVEL SECURITY;

-- Public read-only access to safe leaderboard columns (never exposes session_id to anon)
REVOKE ALL ON TABLE public.leaderboard_entries FROM anon, authenticated;
GRANT SELECT (id, nickname, mode, score, correct_count, total_count, accuracy, time_taken_ms, created_at)
  ON TABLE public.leaderboard_entries TO anon, authenticated;

DROP POLICY IF EXISTS "Allow public read of leaderboard" ON public.leaderboard_entries;
CREATE POLICY "Allow public read of leaderboard"
  ON public.leaderboard_entries
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Note: No INSERT, UPDATE, or DELETE policies are granted to anon/authenticated.
-- Only Vercel serverless functions using the server-side SUPABASE_SERVICE_ROLE_KEY
-- can insert verified scores after validating the HMAC session token and answer key.
