DROP POLICY IF EXISTS "product images read" ON storage.objects;
CREATE POLICY "product images admin read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin'::public.app_role)));