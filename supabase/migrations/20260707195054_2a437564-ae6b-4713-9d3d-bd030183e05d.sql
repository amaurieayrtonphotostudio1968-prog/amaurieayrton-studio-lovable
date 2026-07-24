
CREATE TABLE public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name text NOT NULL,
  public_name text NOT NULL,
  testimonial_text text NOT NULL,
  session_type text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  consent_to_publish boolean NOT NULL DEFAULT false,
  consent_to_use_photo boolean NOT NULL DEFAULT false,
  media_item_id uuid REFERENCES public.media_items(id) ON DELETE SET NULL,
  featured boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  CONSTRAINT testimonials_status_check CHECK (status IN ('pending','approved','rejected')),
  CONSTRAINT testimonials_text_length CHECK (char_length(testimonial_text) BETWEEN 20 AND 2000),
  CONSTRAINT testimonials_client_name_length CHECK (char_length(client_name) BETWEEN 2 AND 120),
  CONSTRAINT testimonials_public_name_length CHECK (char_length(public_name) BETWEEN 1 AND 80),
  CONSTRAINT testimonials_session_type_length CHECK (char_length(session_type) BETWEEN 2 AND 60)
);

CREATE INDEX testimonials_status_idx ON public.testimonials (status);
CREATE INDEX testimonials_featured_idx ON public.testimonials (featured, display_order);

-- Grants: anon may only INSERT (form submissions). Public reads go through
-- get_public_testimonials() to keep client_name / admin_notes server-side.
GRANT INSERT ON public.testimonials TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.testimonials TO authenticated;
GRANT ALL ON public.testimonials TO service_role;

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

-- Anonymous visitors can submit new testimonials, but only as pending and only
-- with explicit publish consent. All privileged fields are forced to safe defaults.
CREATE POLICY "anon submits pending testimonial" ON public.testimonials
  FOR INSERT TO anon
  WITH CHECK (
    status = 'pending'
    AND consent_to_publish = true
    AND featured = false
    AND display_order = 0
    AND approved_at IS NULL
    AND media_item_id IS NULL
    AND admin_notes IS NULL
  );

-- Signed-in non-admin users get the same guarded insert path.
CREATE POLICY "auth submits pending testimonial" ON public.testimonials
  FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role)
    OR (
      status = 'pending'
      AND consent_to_publish = true
      AND featured = false
      AND display_order = 0
      AND approved_at IS NULL
      AND media_item_id IS NULL
      AND admin_notes IS NULL
    )
  );

-- Admins may read/update/delete anything.
CREATE POLICY "admins manage testimonials" ON public.testimonials
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_testimonials_updated_at
  BEFORE UPDATE ON public.testimonials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Public-safe projection: no client_name, no admin_notes, only approved rows.
CREATE OR REPLACE FUNCTION public.get_public_testimonials()
RETURNS TABLE (
  id uuid,
  public_name text,
  testimonial_text text,
  session_type text,
  media_item_id uuid,
  consent_to_use_photo boolean,
  featured boolean,
  display_order integer,
  approved_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, public_name, testimonial_text, session_type, media_item_id,
         consent_to_use_photo, featured, display_order, approved_at
  FROM public.testimonials
  WHERE status = 'approved'
$$;

GRANT EXECUTE ON FUNCTION public.get_public_testimonials() TO anon, authenticated;
