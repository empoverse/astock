-- Storage buckets: public article photos, private documents and barcodes.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'article-images',
    'article-images',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']::text[]
  ),
  (
    'documents',
    'documents',
    false,
    20971520,
    array[
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ]::text[]
  ),
  (
    'barcodes',
    'barcodes',
    false,
    2097152,
    array['image/png', 'image/svg+xml', 'application/pdf']::text[]
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists article_images_public_read on storage.objects;
drop policy if exists article_images_auth_insert on storage.objects;
drop policy if exists article_images_auth_update on storage.objects;
drop policy if exists article_images_auth_delete on storage.objects;
drop policy if exists documents_auth_read on storage.objects;
drop policy if exists documents_auth_insert on storage.objects;
drop policy if exists documents_auth_update on storage.objects;
drop policy if exists documents_auth_delete on storage.objects;
drop policy if exists barcodes_auth_read on storage.objects;
drop policy if exists barcodes_auth_insert on storage.objects;
drop policy if exists barcodes_auth_update on storage.objects;
drop policy if exists barcodes_auth_delete on storage.objects;

create policy article_images_public_read
on storage.objects
for select
to public
using (bucket_id = 'article-images');

create policy article_images_auth_insert
on storage.objects
for insert
to authenticated
with check (bucket_id = 'article-images');

create policy article_images_auth_update
on storage.objects
for update
to authenticated
using (bucket_id = 'article-images')
with check (bucket_id = 'article-images');

create policy article_images_auth_delete
on storage.objects
for delete
to authenticated
using (bucket_id = 'article-images');

create policy documents_auth_read
on storage.objects
for select
to authenticated
using (bucket_id = 'documents');

create policy documents_auth_insert
on storage.objects
for insert
to authenticated
with check (bucket_id = 'documents');

create policy documents_auth_update
on storage.objects
for update
to authenticated
using (bucket_id = 'documents')
with check (bucket_id = 'documents');

create policy documents_auth_delete
on storage.objects
for delete
to authenticated
using (bucket_id = 'documents');

create policy barcodes_auth_read
on storage.objects
for select
to authenticated
using (bucket_id = 'barcodes');

create policy barcodes_auth_insert
on storage.objects
for insert
to authenticated
with check (bucket_id = 'barcodes');

create policy barcodes_auth_update
on storage.objects
for update
to authenticated
using (bucket_id = 'barcodes')
with check (bucket_id = 'barcodes');

create policy barcodes_auth_delete
on storage.objects
for delete
to authenticated
using (bucket_id = 'barcodes');
