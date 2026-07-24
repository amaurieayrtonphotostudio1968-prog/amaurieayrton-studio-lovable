
DROP FUNCTION IF EXISTS public.get_invite_preview(text);

CREATE OR REPLACE FUNCTION public.get_invite_preview(_token text)
RETURNS TABLE(valid boolean, client_first_name text, session_type text, watermarked_path text, phrase_text text)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _inv record;
  _wp text;
BEGIN
  SELECT i.client_label, i.session_type, i.media_item_id, i.used_at, i.phrase_text
    INTO _inv
    FROM public.testimonial_invites i
   WHERE i.token = _token
   LIMIT 1;

  IF _inv IS NULL OR _inv.used_at IS NOT NULL THEN
    RETURN QUERY SELECT false, NULL::text, NULL::text, NULL::text, NULL::text;
    RETURN;
  END IF;

  IF _inv.media_item_id IS NOT NULL THEN
    SELECT m.watermarked_path INTO _wp
      FROM public.media_items m
     WHERE m.id = _inv.media_item_id AND m.is_active = true
     LIMIT 1;
  END IF;

  RETURN QUERY SELECT
    true,
    COALESCE(split_part(btrim(_inv.client_label), ' ', 1), '')::text,
    COALESCE(_inv.session_type, '')::text,
    _wp,
    _inv.phrase_text;
END;
$function$;
