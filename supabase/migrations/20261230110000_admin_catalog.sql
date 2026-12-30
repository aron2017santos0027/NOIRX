-- NOIRX admin flag + catalog management policies.
-- Apply in the Supabase SQL Editor after the initial schema.

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- Security-definer helper so policies can check admin status without
-- recursive RLS evaluation on public.profiles.
create or replace function public.noirx_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.is_admin = true
  );
$$;

revoke execute on function public.noirx_is_admin() from public, anon;
grant execute on function public.noirx_is_admin() to authenticated;

-- Admins manage the catalog (including unpublished items).
drop policy if exists "Admins manage series" on public.content_series;
create policy "Admins manage series"
  on public.content_series for all to authenticated
  using (public.noirx_is_admin())
  with check (public.noirx_is_admin());

drop policy if exists "Admins manage episodes" on public.episodes;
create policy "Admins manage episodes"
  on public.episodes for all to authenticated
  using (public.noirx_is_admin())
  with check (public.noirx_is_admin());

-- Admins upload/replace/remove video files in the private bucket.
drop policy if exists "Admins upload NOIRX videos" on storage.objects;
create policy "Admins upload NOIRX videos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'noirx-videos' and public.noirx_is_admin());

drop policy if exists "Admins update NOIRX videos" on storage.objects;
create policy "Admins update NOIRX videos"
  on storage.objects for update to authenticated
  using (bucket_id = 'noirx-videos' and public.noirx_is_admin())
  with check (bucket_id = 'noirx-videos' and public.noirx_is_admin());

drop policy if exists "Admins delete NOIRX videos" on storage.objects;
create policy "Admins delete NOIRX videos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'noirx-videos' and public.noirx_is_admin());

drop policy if exists "Admins read NOIRX videos" on storage.objects;
create policy "Admins read NOIRX videos"
  on storage.objects for select to authenticated
  using (bucket_id = 'noirx-videos' and public.noirx_is_admin());
