-- Restrict EXECUTE on SECURITY DEFINER functions to only the roles that need them.
-- public_guide_completion_counts must remain callable by anon (public guides page).

REVOKE ALL ON FUNCTION public.increment_guide_stat(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_get_guide_stats() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.grant_initial_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.public_guide_completion_counts() FROM PUBLIC;

-- Grant only where needed
GRANT EXECUTE ON FUNCTION public.increment_guide_stat(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_get_guide_stats() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.public_guide_completion_counts() TO anon, authenticated, service_role;