DROP POLICY IF EXISTS "public reads guide covers" ON storage.objects;
CREATE POLICY "public reads guide covers" ON storage.objects
FOR SELECT TO anon
USING (
  bucket_id = 'guide-covers'
  AND EXISTS (
    SELECT 1 FROM public.guides g
    WHERE g.cover_path = storage.objects.name AND g.active = true
  )
);