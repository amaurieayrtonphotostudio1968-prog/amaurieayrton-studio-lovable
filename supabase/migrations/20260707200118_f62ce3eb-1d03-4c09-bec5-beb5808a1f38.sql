
-- Switch the public testimonials reader to SECURITY INVOKER so it no longer
-- bypasses RLS as the definer. Access is now enforced by RLS + column grants.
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
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT id, public_name, testimonial_text, session_type, media_item_id,
         consent_to_use_photo, featured, display_order, approved_at
  FROM public.testimonials
  WHERE status = 'approved'
$$;

-- Allow anon/authenticated to read ONLY approved rows via RLS.
CREATE POLICY "public reads approved testimonials" ON public.testimonials
  FOR SELECT TO anon, authenticated
  USING (status = 'approved');

-- Restrict anon column-level access: never expose client_name / admin_notes
-- / status / consent_to_publish / timestamps other than approved_at.
REVOKE SELECT ON public.testimonials FROM anon;
GRANT SELECT (
  id,
  public_name,
  testimonial_text,
  session_type,
  media_item_id,
  consent_to_use_photo,
  featured,
  display_order,
  approved_at
) ON public.testimonials TO anon;
