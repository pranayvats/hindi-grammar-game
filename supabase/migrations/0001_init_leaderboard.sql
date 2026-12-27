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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT valid_correct_count CHECK (correct_count <= total_count),
  CONSTRAINT valid_accuracy CHECK (accuracy = round(correct_count * 100.0 / total_count)),
  CONSTRAINT valid_mode_limits CHECK ((mode = 'mahayuddh' AND total_count = 15 AND score <= 6000)
    OR (mode = 'timeChallenge' AND time_taken_ms <= 60000)),
  CONSTRAINT valid_nickname CHECK (nickname !~ '[[:cntrl:]<>@]' AND nickname ~ '[A-Za-zअ-हक़-य़]'
    AND length(regexp_replace(nickname, '[^0-9०-९]', '', 'g')) < 7)
);

-- Indexes for fast Today & All-Time leaderboard queries
CREATE INDEX IF NOT EXISTS idx_leaderboard_mode_score
  ON public.leaderboard_entries (mode, score DESC, time_taken_ms ASC);

CREATE INDEX IF NOT EXISTS idx_leaderboard_mode_created_score
  ON public.leaderboard_entries (mode, created_at DESC, score DESC, time_taken_ms ASC);

-- Enable Row Level Security (mandatory)
ALTER TABLE public.leaderboard_entries ENABLE ROW LEVEL SECURITY;

-- Only the API can read or write rows. The leaderboard endpoint returns an
-- explicit, safe projection of the top 50.
REVOKE ALL ON TABLE public.leaderboard_entries FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.leaderboard_entries TO service_role;
DROP POLICY IF EXISTS "Allow public read of leaderboard" ON public.leaderboard_entries;

-- Shared rate buckets protect all serverless instances; identifiers are HMACs
-- of network addresses, never raw addresses.
CREATE TABLE IF NOT EXISTS public.game_rate_limits (
  bucket text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  hits integer NOT NULL CHECK (hits > 0)
);
ALTER TABLE public.game_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.game_rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.game_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_game_limit(p_bucket text, p_limit integer)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE current_hits integer;
BEGIN
  IF length(p_bucket) > 96 OR p_limit < 1 OR p_limit > 120 THEN RETURN false; END IF;
  INSERT INTO public.game_rate_limits AS rates (bucket, window_start, hits)
    VALUES (p_bucket, now(), 1)
    ON CONFLICT (bucket) DO UPDATE SET
      hits = CASE WHEN rates.window_start <= now() - interval '1 minute' THEN 1 ELSE rates.hits + 1 END,
      window_start = CASE WHEN rates.window_start <= now() - interval '1 minute' THEN now() ELSE rates.window_start END
    RETURNING hits INTO current_hits;
  -- Bound the retention of address-derived hashes.
  IF random() < 0.02 THEN
    DELETE FROM public.game_rate_limits WHERE window_start < now() - interval '10 minutes';
  END IF;
  RETURN current_hits <= p_limit;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_game_limit(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_game_limit(text, integer) TO service_role;

