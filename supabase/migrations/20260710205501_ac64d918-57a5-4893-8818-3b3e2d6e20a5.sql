
CREATE TABLE public.testimonial_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text UNIQUE NOT NULL,
  client_label text,
  note text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  used_at timestamptz,
  used_by_testimonial_id uuid REFERENCES public.testimonials(id) ON DELETE SET NULL
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.testimonial_invites TO authenticated;
GRANT ALL ON public.testimonial_invites TO service_role;

ALTER TABLE public.testimonial_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins manage invites"
  ON public.testimonial_invites FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Remove open-submit policies: submission now goes through the SECURITY DEFINER RPC only.
DROP POLICY IF EXISTS "anon submits pending testimonial" ON public.testimonials;
DROP POLICY IF EXISTS "auth submits pending testimonial" ON public.testimonials;

CREATE OR REPLACE FUNCTION public.validate_testimonial_invite(_token text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.testimonial_invites
    WHERE token = _token AND used_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.submit_testimonial_with_invite(
  _token text,
  _client_name text,
  _public_name text,
  _session_type text,
  _testimonial_text text,
  _consent_to_use_photo boolean
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _invite_id uuid;
  _new_id uuid;
BEGIN
  SELECT id INTO _invite_id
  FROM public.testimonial_invites
  WHERE token = _token AND used_at IS NULL
  FOR UPDATE;

  IF _invite_id IS NULL THEN
    RAISE EXCEPTION 'invite_invalid';
  END IF;

  IF length(btrim(_client_name)) < 2 THEN RAISE EXCEPTION 'name_required'; END IF;
  IF length(btrim(_public_name)) < 1 THEN RAISE EXCEPTION 'public_name_required'; END IF;
  IF length(btrim(_session_type)) < 2 THEN RAISE EXCEPTION 'session_required'; END IF;
  IF length(btrim(_testimonial_text)) < 20 THEN RAISE EXCEPTION 'text_too_short'; END IF;
  IF length(btrim(_testimonial_text)) > 2000 THEN RAISE EXCEPTION 'text_too_long'; END IF;

  INSERT INTO public.testimonials (
    client_name, public_name, session_type, testimonial_text,
    status, consent_to_publish, consent_to_use_photo
  ) VALUES (
    btrim(_client_name), btrim(_public_name), btrim(_session_type), btrim(_testimonial_text),
    'pending', true, COALESCE(_consent_to_use_photo, false)
  )
  RETURNING id INTO _new_id;

  UPDATE public.testimonial_invites
    SET used_at = now(), used_by_testimonial_id = _new_id
    WHERE id = _invite_id;

  RETURN _new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_testimonial_invite(text) FROM public;
GRANT EXECUTE ON FUNCTION public.validate_testimonial_invite(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.submit_testimonial_with_invite(text, text, text, text, text, boolean) FROM public;
GRANT EXECUTE ON FUNCTION public.submit_testimonial_with_invite(text, text, text, text, text, boolean) TO anon, authenticated;
