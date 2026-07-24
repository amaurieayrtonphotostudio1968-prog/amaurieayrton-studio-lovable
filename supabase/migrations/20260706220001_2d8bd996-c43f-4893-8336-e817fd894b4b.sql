
-- Tighten storage.objects policies for guide covers and pdfs
DROP POLICY IF EXISTS "auth reads guide covers" ON storage.objects;
CREATE POLICY "auth reads guide covers" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'guide-covers'
    AND (
      public.has_role(auth.uid(), 'admin'::app_role)
      OR EXISTS (
        SELECT 1 FROM public.guides g
        WHERE g.cover_path = storage.objects.name AND g.active = true
      )
    )
  );

-- Remove blanket authenticated read of PDFs; downloads must go through the server unlock flow (signed URLs via service role)
DROP POLICY IF EXISTS "auth reads guide pdfs" ON storage.objects;

-- Restrict SECURITY DEFINER function so anon cannot execute it directly
REVOKE EXECUTE ON FUNCTION public.increment_guide_stat(uuid, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.increment_guide_stat(uuid, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.increment_guide_stat(uuid, text) TO authenticated, service_role;
