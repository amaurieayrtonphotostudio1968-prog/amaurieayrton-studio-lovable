
ALTER TABLE public.guide_unlock_attempts
  ADD COLUMN IF NOT EXISTS download_started_at timestamptz;

CREATE INDEX IF NOT EXISTS guide_unlock_attempts_download_started_idx
  ON public.guide_unlock_attempts (guide_id, visitor_token)
  WHERE download_started_at IS NOT NULL;
