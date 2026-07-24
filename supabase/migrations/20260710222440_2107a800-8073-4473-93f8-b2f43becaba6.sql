
-- Explicit admin-only SELECT policies for visitor unlock tracking tables
CREATE POLICY "Admins can view all unlock attempts"
  ON public.guide_unlock_attempts
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can view all unlock events"
  ON public.guide_unlock_events
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
