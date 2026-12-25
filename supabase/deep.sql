-- Second reading of each program's official pages: cookie window, payout rules, tier requirements, onboarding steps, certification, named partners.
-- Run once in the Supabase SQL editor (safe to run again).
alter table public.programs
  add column if not exists deep jsonb,
  add column if not exists deep_checked_at timestamptz,
  add column if not exists deep_status text;
create index if not exists programs_deep_todo on public.programs (id) where deep_checked_at is null;
