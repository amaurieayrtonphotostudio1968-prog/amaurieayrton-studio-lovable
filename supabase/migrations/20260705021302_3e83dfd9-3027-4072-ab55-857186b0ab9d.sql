
CREATE TABLE public.guide_unlock_attempts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  guide_id uuid NOT NULL REFERENCES public.guides(id) ON DELETE CASCADE,
  visitor_token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '20 minutes')
);
CREATE INDEX guide_unlock_attempts_guide_idx ON public.guide_unlock_attempts(guide_id);
CREATE INDEX guide_unlock_attempts_expires_idx ON public.guide_unlock_attempts(expires_at);

GRANT ALL ON public.guide_unlock_attempts TO service_role;
ALTER TABLE public.guide_unlock_attempts ENABLE ROW LEVEL SECURITY;
-- No policies: only service_role can access, RLS blocks anon/authenticated entirely.

CREATE TABLE public.guide_unlock_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  attempt_id uuid NOT NULL REFERENCES public.guide_unlock_attempts(id) ON DELETE CASCADE,
  step text NOT NULL CHECK (step IN ('instagram','post','share','confirm')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, step)
);
CREATE INDEX guide_unlock_events_attempt_idx ON public.guide_unlock_events(attempt_id);

GRANT ALL ON public.guide_unlock_events TO service_role;
ALTER TABLE public.guide_unlock_events ENABLE ROW LEVEL SECURITY;
-- No policies: service_role only.
