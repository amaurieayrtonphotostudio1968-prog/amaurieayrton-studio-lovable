
CREATE POLICY "admins manage guide covers" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'guide-covers' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'guide-covers' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins manage guide pdfs" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'guide-pdfs' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'guide-pdfs' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "auth reads guide covers" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'guide-covers');

CREATE POLICY "auth reads guide pdfs" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'guide-pdfs');
