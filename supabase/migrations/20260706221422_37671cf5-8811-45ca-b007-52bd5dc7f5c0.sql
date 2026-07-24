
CREATE OR REPLACE FUNCTION public.admin_get_guide_stats()
RETURNS TABLE(
  guide_id uuid,
  attempts_total bigint,
  completions_total bigint,
  unique_completed_visitors bigint,
  downloads_started_total bigint,
  unique_download_visitors bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
    SELECT
      a.guide_id,
      COUNT(*)::bigint AS attempts_total,
      COUNT(*) FILTER (WHERE a.completed_at IS NOT NULL)::bigint AS completions_total,
      COUNT(DISTINCT a.visitor_token) FILTER (WHERE a.completed_at IS NOT NULL)::bigint AS unique_completed_visitors,
      COUNT(*) FILTER (WHERE a.download_started_at IS NOT NULL)::bigint AS downloads_started_total,
      COUNT(DISTINCT a.visitor_token) FILTER (WHERE a.download_started_at IS NOT NULL)::bigint AS unique_download_visitors
    FROM public.guide_unlock_attempts a
    GROUP BY a.guide_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_guide_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_get_guide_stats() FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_get_guide_stats() TO authenticated, service_role;
