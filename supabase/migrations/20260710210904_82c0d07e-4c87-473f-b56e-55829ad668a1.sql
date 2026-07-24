
ALTER TABLE public.testimonial_invites
  ADD COLUMN IF NOT EXISTS session_type text,
  ADD COLUMN IF NOT EXISTS media_item_id uuid REFERENCES public.media_items(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sent_at timestamptz;
