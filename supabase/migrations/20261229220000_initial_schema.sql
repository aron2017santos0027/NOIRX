-- NOIRX initial schema
-- Apply in the Supabase SQL Editor. Private video storage; no public bucket.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  premium_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.age_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected', 'expired')),
  provider text,
  provider_reference text,
  verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.content_series (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  synopsis text,
  cover_path text,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.content_series(id) on delete cascade,
  episode_number integer not null check (episode_number > 0),
  title text not null,
  synopsis text,
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  storage_path text not null unique,
  is_free boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (series_id, episode_number)
);

create index if not exists episodes_series_id_idx on public.episodes(series_id);
create index if not exists episodes_published_idx on public.episodes(published);
create index if not exists age_verifications_user_status_idx on public.age_verifications(user_id, status);

alter table public.profiles enable row level security;
alter table public.age_verifications enable row level security;
alter table public.content_series enable row level security;
alter table public.episodes enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "Users can read own age verification" on public.age_verifications;
create policy "Users can read own age verification"
  on public.age_verifications for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Verified adults can read published series" on public.content_series;
create policy "Verified adults can read published series"
  on public.content_series for select to authenticated
  using (
    published = true
    and exists (
      select 1 from public.age_verifications av
      where av.user_id = (select auth.uid())
        and av.status = 'verified'
        and (av.expires_at is null or av.expires_at > now())
    )
  );

drop policy if exists "Eligible adults can read episodes" on public.episodes;
create policy "Eligible adults can read episodes"
  on public.episodes for select to authenticated
  using (
    published = true
    and exists (
      select 1
      from public.age_verifications av
      where av.user_id = (select auth.uid())
        and av.status = 'verified'
        and (av.expires_at is null or av.expires_at > now())
    )
    and (
      is_free = true
      or exists (
        select 1 from public.profiles p
        where p.id = (select auth.uid())
          and p.plan = 'premium'
          and (p.premium_until is null or p.premium_until > now())
      )
    )
  );

-- New accounts receive a free profile. Plan/verification changes remain server-controlled.
create or replace function public.noirx_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists noirx_on_auth_user_created on auth.users;
create trigger noirx_on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.noirx_handle_new_user();

-- Safe connectivity probe; returns no user or secret data.
create or replace function public.noirx_connection_check()
returns jsonb
language sql
stable
as $$
  select jsonb_build_object('connected', true, 'project', 'NOIRX');
$$;

grant execute on function public.noirx_connection_check() to anon, authenticated;

-- Private bucket. Video playback must use short-lived signed URLs after server-side checks.
insert into storage.buckets (id, name, public)
values ('noirx-videos', 'noirx-videos', false)
on conflict (id) do update set public = false;

drop policy if exists "Verified adults can read eligible NOIRX videos" on storage.objects;
create policy "Verified adults can read eligible NOIRX videos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'noirx-videos'
    and exists (
      select 1
      from public.episodes e
      join public.age_verifications av on av.user_id = (select auth.uid())
      where e.storage_path = storage.objects.name
        and e.published = true
        and av.status = 'verified'
        and (av.expires_at is null or av.expires_at > now())
        and (
          e.is_free = true
          or exists (
            select 1 from public.profiles p
            where p.id = (select auth.uid())
              and p.plan = 'premium'
              and (p.premium_until is null or p.premium_until > now())
          )
        )
    )
  );
