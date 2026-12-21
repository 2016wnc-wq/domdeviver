create index if not exists products_images_gin_idx on public.products using gin (images);

create policy "product images of listed products read"
on storage.objects
for select
to anon, authenticated
using (
  bucket_id = 'product-images'
  and exists (
    select 1 from public.products p
    where p.archived = false and p.images @> array[storage.objects.name]
  )
);