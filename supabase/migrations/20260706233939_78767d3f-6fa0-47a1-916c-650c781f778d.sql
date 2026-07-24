
ALTER TABLE public.media_items
  ADD COLUMN IF NOT EXISTS usage_locations text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS show_in_portfolio boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_in_home boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS source_key text;

CREATE UNIQUE INDEX IF NOT EXISTS media_items_source_key_uidx
  ON public.media_items(source_key) WHERE source_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS media_items_usage_locations_idx
  ON public.media_items USING gin(usage_locations);
