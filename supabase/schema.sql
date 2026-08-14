-- Branded FAST Timetable configuration storage
create extension if not exists "pgcrypto";

create table if not exists public.school_sheets (
  id uuid primary key default gen_random_uuid(),
  school text not null unique check (school in ('FSC', 'FSM', 'FSE')),
  sheet_url text,
  active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.school_sheets enable row level security;

-- No anon/authenticated policies are intentionally created. Only the server's
-- service-role client can access this configuration.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists school_sheets_updated_at on public.school_sheets;
create trigger school_sheets_updated_at
before update on public.school_sheets
for each row execute procedure public.set_updated_at();

insert into public.school_sheets (school, sheet_url, active)
values
  ('FSC', 'https://docs.google.com/spreadsheets/d/1vlTuotLw34fedME3gNQj09cZw-todVomxAiu5P1wZ6Q/htmlview?gid=1174567785', true),
  ('FSM', null, false),
  ('FSE', null, false)
on conflict (school) do nothing;
