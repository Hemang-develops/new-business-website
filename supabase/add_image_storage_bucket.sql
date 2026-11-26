-- Create and configure public storage buckets for website images.
-- Run this once in your Supabase SQL Editor (Dashboard -> SQL Editor).

-- 1. Create or ensure 'website-image-storage' bucket exists and is public
insert into storage.buckets (id, name, public, file_size_limit)
values ('website-image-storage', 'website-image-storage', true, 10485760)
on conflict (id) do update
set public = true,
    file_size_limit = 10485760;

-- 2. Create or ensure 'site-media' bucket exists and is public (default fallback)
insert into storage.buckets (id, name, public, file_size_limit)
values ('site-media', 'site-media', true, 10485760)
on conflict (id) do update
set public = true,
    file_size_limit = 10485760;

-- 3. Allow public read access to images in these buckets
drop policy if exists "Public website image read access" on storage.objects;
create policy "Public website image read access"
  on storage.objects for select
  to public
  using (bucket_id in ('website-image-storage', 'site-media'));

-- 4. Allow authenticated users (admin) to upload images
drop policy if exists "Authenticated users upload website images" on storage.objects;
create policy "Authenticated users upload website images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('website-image-storage', 'site-media')
    and public.is_storefront_admin()
  );

-- 5. Allow authenticated users (admin) to update images
drop policy if exists "Authenticated users update website images" on storage.objects;
create policy "Authenticated users update website images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('website-image-storage', 'site-media')
    and public.is_storefront_admin()
  )
  with check (
    bucket_id in ('website-image-storage', 'site-media')
    and public.is_storefront_admin()
  );

-- 6. Allow authenticated users (admin) to delete images
drop policy if exists "Authenticated users delete website images" on storage.objects;
create policy "Authenticated users delete website images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('website-image-storage', 'site-media')
    and public.is_storefront_admin()
  );
