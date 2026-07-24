
CREATE POLICY "public reads guide covers"
ON storage.objects FOR SELECT
TO anon
USING (bucket_id = 'guide-covers');

CREATE POLICY "public reads guide pdfs"
ON storage.objects FOR SELECT
TO anon
USING (bucket_id = 'guide-pdfs');
