-- Program terms read from each program's official page (commission, recurring, regions, MDF and so on).
-- Run once in the Supabase SQL editor (safe to run again).
alter table public.programs
  add column if not exists terms jsonb,
  add column if not exists terms_checked_at timestamptz,
  add column if not exists terms_status text,
  add column if not exists terms_public boolean not null default false;
create index if not exists programs_terms_todo on public.programs (id) where terms_checked_at is null;
