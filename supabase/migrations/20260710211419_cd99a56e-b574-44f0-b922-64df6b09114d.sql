
-- Remove broad public SELECT on testimonials that exposed internal columns
DROP POLICY IF EXISTS "public reads approved testimonials" ON public.testimonials;

-- Public consumers must go through this RPC, which returns only safe columns.
-- Switch to SECURITY DEFINER so it works with the public SELECT policy removed.
CREATE OR REPLACE FUNCTION public.get_public_testimonials()
RETURNS TABLE(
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
SET search_path TO 'public'
AS $$
  SELECT id, public_name, testimonial_text, session_type, media_item_id,
         consent_to_use_photo, featured, display_order, approved_at
  FROM public.testimonials
  WHERE status = 'approved'
$$;

REVOKE ALL ON FUNCTION public.get_public_testimonials() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_testimonials() TO anon, authenticated;
