-- Supabase PostgreSQL + Auth + Storage schema for Heryana Romansyah P. Portfolio CMS
-- Hardened for RLS best practices, zero security/performance advisor warnings, and clean storage access.

create extension if not exists pgcrypto;
create schema if not exists private;

-- 1. Admin allowlist (maps auth.users IDs permitted to edit CMS content)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Non-exposed helper check used by RLS policies
create or replace function private.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_portfolio_admin() to authenticated;

-- Shared updated_at trigger with locked search_path
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Single-row site settings (Hero, About, Skills, Approach, Contact)
create table if not exists public.site_settings (
  id text primary key default 'main',
  hero jsonb not null,
  about jsonb not null,
  skills jsonb not null,
  approach jsonb not null,
  contact jsonb not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated on public.site_settings;
create trigger trg_site_settings_updated
before update on public.site_settings
for each row execute function public.touch_updated_at();

-- 3. Portfolio projects (cards, featured hero showcase toggle, engineering index)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text not null,
  tags text[] not null default '{}',
  status text not null default 'Personal',
  year text not null,
  category text not null check (category in ('rust', 'web', 'ai')),
  image text,
  image_alt text,
  website_url text,
  github_url text,
  case_study_slug text,
  featured boolean not null default false,
  featured_summary text,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_published_order
  on public.projects (published, sort_order);

drop trigger if exists trg_projects_updated on public.projects;
create trigger trg_projects_updated
before update on public.projects
for each row execute function public.touch_updated_at();

-- 4. Project case studies (/projects/:slug)
create table if not exists public.case_studies (
  slug text primary key,
  name text not null,
  eyebrow text not null,
  year text not null,
  summary text not null,
  role text not null,
  stack text[] not null default '{}',
  challenge text not null,
  approach text not null,
  outcome text not null,
  images jsonb not null default '[]'::jsonb,
  showcases jsonb not null default '[]'::jsonb,
  links jsonb not null default '[]'::jsonb,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_case_studies_updated on public.case_studies;
create trigger trg_case_studies_updated
before update on public.case_studies
for each row execute function public.touch_updated_at();

-- 5. Editorial blog posts (/blog and /blog/:slug)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text not null default '',
  content_md text not null default '',
  cover_image text,
  cover_alt text,
  cover_images jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_published_at
  on public.posts (published, published_at desc);

drop trigger if exists trg_posts_updated on public.posts;
create trigger trg_posts_updated
before update on public.posts
for each row execute function public.touch_updated_at();

-- Row-Level Security
alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.projects enable row level security;
alter table public.case_studies enable row level security;
alter table public.posts enable row level security;

-- admin_users policies (read own membership only; manage via SQL Editor)
drop policy if exists "admin_users_read_own" on public.admin_users;
create policy "admin_users_read_own"
on public.admin_users for select
to authenticated
using ((select auth.uid()) = user_id);

-- site_settings policies (separate SELECT vs write to avoid multiple permissive policies)
drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read"
on public.site_settings for select
to anon, authenticated
using (true);

drop policy if exists "site_settings_admin_all" on public.site_settings;
drop policy if exists "site_settings_admin_insert" on public.site_settings;
create policy "site_settings_admin_insert"
on public.site_settings for insert
to authenticated
with check (private.is_portfolio_admin());

drop policy if exists "site_settings_admin_update" on public.site_settings;
create policy "site_settings_admin_update"
on public.site_settings for update
to authenticated
using (private.is_portfolio_admin())
with check (private.is_portfolio_admin());

drop policy if exists "site_settings_admin_delete" on public.site_settings;
create policy "site_settings_admin_delete"
on public.site_settings for delete
to authenticated
using (private.is_portfolio_admin());

-- projects policies
drop policy if exists "projects_public_read" on public.projects;
create policy "projects_public_read"
on public.projects for select
to anon, authenticated
using (published = true or private.is_portfolio_admin());

drop policy if exists "projects_admin_write" on public.projects;
drop policy if exists "projects_admin_insert" on public.projects;
create policy "projects_admin_insert"
on public.projects for insert
to authenticated
with check (private.is_portfolio_admin());

drop policy if exists "projects_admin_update" on public.projects;
create policy "projects_admin_update"
on public.projects for update
to authenticated
using (private.is_portfolio_admin())
with check (private.is_portfolio_admin());

drop policy if exists "projects_admin_delete" on public.projects;
create policy "projects_admin_delete"
on public.projects for delete
to authenticated
using (private.is_portfolio_admin());

-- case_studies policies
drop policy if exists "case_studies_public_read" on public.case_studies;
create policy "case_studies_public_read"
on public.case_studies for select
to anon, authenticated
using (published = true or private.is_portfolio_admin());

drop policy if exists "case_studies_admin_write" on public.case_studies;
drop policy if exists "case_studies_admin_insert" on public.case_studies;
create policy "case_studies_admin_insert"
on public.case_studies for insert
to authenticated
with check (private.is_portfolio_admin());

drop policy if exists "case_studies_admin_update" on public.case_studies;
create policy "case_studies_admin_update"
on public.case_studies for update
to authenticated
using (private.is_portfolio_admin())
with check (private.is_portfolio_admin());

drop policy if exists "case_studies_admin_delete" on public.case_studies;
create policy "case_studies_admin_delete"
on public.case_studies for delete
to authenticated
using (private.is_portfolio_admin());

-- posts policies
drop policy if exists "posts_public_read" on public.posts;
create policy "posts_public_read"
on public.posts for select
to anon, authenticated
using (published = true or private.is_portfolio_admin());

drop policy if exists "posts_admin_write" on public.posts;
drop policy if exists "posts_admin_insert" on public.posts;
create policy "posts_admin_insert"
on public.posts for insert
to authenticated
with check (private.is_portfolio_admin());

drop policy if exists "posts_admin_update" on public.posts;
create policy "posts_admin_update"
on public.posts for update
to authenticated
using (private.is_portfolio_admin())
with check (private.is_portfolio_admin());

drop policy if exists "posts_admin_delete" on public.posts;
create policy "posts_admin_delete"
on public.posts for delete
to authenticated
using (private.is_portfolio_admin());

-- Public Storage bucket for project screenshots, case study galleries, and blog covers
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "portfolio_media_public_read" on storage.objects;
create policy "portfolio_media_public_read"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'portfolio-media');

drop policy if exists "portfolio_media_admin_insert" on storage.objects;
create policy "portfolio_media_admin_insert"
on storage.objects for insert
to authenticated
with check (bucket_id = 'portfolio-media' and private.is_portfolio_admin());

drop policy if exists "portfolio_media_admin_update" on storage.objects;
create policy "portfolio_media_admin_update"
on storage.objects for update
to authenticated
using (bucket_id = 'portfolio-media' and private.is_portfolio_admin())
with check (bucket_id = 'portfolio-media' and private.is_portfolio_admin());

drop policy if exists "portfolio_media_admin_delete" on storage.objects;
create policy "portfolio_media_admin_delete"
on storage.objects for delete
to authenticated
using (bucket_id = 'portfolio-media' and private.is_portfolio_admin());

-- ============================================================================
-- AFTER CREATING YOUR USER IN SUPABASE AUTHENTICATION -> USERS:
-- Run the SQL below (replace with your login email) to grant CMS admin access:
--
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'yannz.2005@gmail.com'
-- on conflict do nothing;
-- ============================================================================
