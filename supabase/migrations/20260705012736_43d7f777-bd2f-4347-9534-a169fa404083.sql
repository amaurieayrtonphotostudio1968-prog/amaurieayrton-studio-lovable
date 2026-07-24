
ALTER TABLE public.guides
  ADD COLUMN IF NOT EXISTS unlock_mode text NOT NULL DEFAULT 'direct',
  ADD COLUMN IF NOT EXISTS require_instagram boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS require_post boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS require_share boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS require_confirm boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS instagram_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS post_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS share_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS share_message text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS view_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS modal_open_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS instagram_click_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS post_click_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS share_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unlock_count integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.increment_guide_stat(_guide_id uuid, _stat text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _stat NOT IN (
    'view_count','modal_open_count','instagram_click_count',
    'post_click_count','share_count','unlock_count','download_count'
  ) THEN
    RAISE EXCEPTION 'invalid stat %', _stat;
  END IF;

  EXECUTE format(
    'UPDATE public.guides SET %I = %I + 1 WHERE id = $1 AND active = true',
    _stat, _stat
  ) USING _guide_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_guide_stat(uuid, text) TO anon, authenticated;
