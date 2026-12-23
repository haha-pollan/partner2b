-- Ask Partner2B chat: sign-ups, daily usage counters and a log of questions. Server only (service key).
create table if not exists public.chat_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  consent boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.chat_usage (
  day date not null,
  k text not null,
  n int not null default 0,
  primary key (day, k)
);
create table if not exists public.chat_messages (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  user_id uuid,
  question text,
  status text,
  slugs text[]
);
alter table public.chat_users enable row level security;
alter table public.chat_usage enable row level security;
alter table public.chat_messages enable row level security;
grant select, insert, update on public.chat_users to service_role;
grant select, insert, update on public.chat_usage to service_role;
grant select, insert on public.chat_messages to service_role;
grant usage, select on sequence public.chat_messages_id_seq to service_role;

-- One atomic counter bump. Returns the new count for that day and key.
create or replace function public.chat_bump(p_day date, p_k text) returns int
language sql security definer set search_path = public as $$
  insert into public.chat_usage (day, k, n) values (p_day, p_k, 1)
  on conflict (day, k) do update set n = public.chat_usage.n + 1
  returning n
$$;
revoke all on function public.chat_bump(date, text) from public, anon, authenticated;
grant execute on function public.chat_bump(date, text) to service_role;
