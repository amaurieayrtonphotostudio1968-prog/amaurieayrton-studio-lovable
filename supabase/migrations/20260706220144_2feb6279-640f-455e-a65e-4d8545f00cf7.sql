
ALTER TABLE public.guide_unlock_attempts
  ADD COLUMN IF NOT EXISTS completed_at timestamptz;

CREATE INDEX IF NOT EXISTS guide_unlock_attempts_completed_idx
  ON public.guide_unlock_attempts (guide_id, visitor_token)
  WHERE completed_at IS NOT NULL;
