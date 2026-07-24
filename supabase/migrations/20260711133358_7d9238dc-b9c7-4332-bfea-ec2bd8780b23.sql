
DROP POLICY IF EXISTS "public read active media" ON storage.objects;
DROP POLICY IF EXISTS "authenticated read media" ON storage.objects;

CREATE POLICY "public read active media"
ON storage.objects FOR SELECT TO anon
USING (
  bucket_id = 'media'
  AND EXISTS (
    SELECT 1 FROM public.media_items
    WHERE media_items.is_active = true
      AND (media_items.storage_path = objects.name
        OR media_items.watermarked_path = objects.name)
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
      WHERE media_items.is_active = true
        AND (media_items.storage_path = objects.name
          OR media_items.watermarked_path = objects.name)
    )
  )
);
