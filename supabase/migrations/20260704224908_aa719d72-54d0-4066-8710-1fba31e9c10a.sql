-- Restrict anonymous storage access to only active media items
DROP POLICY IF EXISTS "public read media" ON storage.objects;
DROP POLICY IF EXISTS "authenticated read media" ON storage.objects;
DROP POLICY IF EXISTS "admins write media" ON storage.objects;
DROP POLICY IF EXISTS "admins update media" ON storage.objects;
DROP POLICY IF EXISTS "admins delete media" ON storage.objects;

CREATE POLICY "public read active media"
ON storage.objects FOR SELECT TO anon
USING (
  bucket_id = 'media'
  AND EXISTS (
    SELECT 1 FROM public.media_items
    WHERE storage_path = storage.objects.name AND is_active = true
  )
);

CREATE POLICY "authenticated read media"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.media_items
      WHERE storage_path = storage.objects.name AND is_active = true
    )
  )
);

CREATE POLICY "admins write media"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "admins update media"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "admins delete media"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'::public.app_role));