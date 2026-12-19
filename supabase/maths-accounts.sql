-- Maths Hub student accounts: tables, row level security and the sign-up lock.
-- Accounts are only ever made by the mh-admin function (teacher setup and teacher-made students).
-- Helper functions live in mh_private, which the public API does not expose.

create schema if not exists mh_private;
revoke all on schema mh_private from public, anon, authenticated;
grant usage on schema mh_private to authenticated;

create table public.mh_teachers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (length(name) <= 60),
  created_at timestamptz not null default now()
);

create table public.mh_students (
  user_id uuid primary key references auth.users (id) on delete cascade,
  teacher_id uuid not null references public.mh_teachers (user_id) on delete restrict,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9._-]{2,29}$'),
  display_name text not null default '' check (length(display_name) <= 60),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index mh_students_teacher_idx on public.mh_students (teacher_id);

create table public.mh_records (
  user_id uuid not null references public.mh_students (user_id) on delete cascade,
  key text not null check (length(key) <= 100 and (key ~ '^mathsHub\.[A-Za-z0-9._-]+$' or key = 'timesTablesTrainer.v1')),
  raw text not null check (length(raw) <= 1000000),
  client_ts bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- One-time setup code (stored as a SHA-256 hash). No policies: only the server's secret key reads it.
create table public.mh_settings (k text primary key, v text not null);

alter table public.mh_teachers enable row level security;
alter table public.mh_students enable row level security;
alter table public.mh_records enable row level security;
alter table public.mh_settings enable row level security;

create function mh_private.is_active_student() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mh_students s where s.user_id = (select auth.uid()) and s.active)
$$;
create function mh_private.teaches(student uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mh_students s where s.user_id = student and s.teacher_id = (select auth.uid()))
$$;
revoke all on function mh_private.is_active_student() from public, anon;
revoke all on function mh_private.teaches(uuid) from public, anon;
grant execute on function mh_private.is_active_student() to authenticated;
grant execute on function mh_private.teaches(uuid) to authenticated;

create policy "teacher reads own row" on public.mh_teachers
  for select to authenticated using (user_id = (select auth.uid()));

create policy "student or their teacher reads the student row" on public.mh_students
  for select to authenticated using (user_id = (select auth.uid()) or teacher_id = (select auth.uid()));

create policy "student or their teacher reads records" on public.mh_records
  for select to authenticated
  using ((user_id = (select auth.uid()) and (select mh_private.is_active_student())) or (select mh_private.teaches(user_id)));
create policy "student adds own records" on public.mh_records
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select mh_private.is_active_student()));
create policy "student updates own records" on public.mh_records
  for update to authenticated
  using (user_id = (select auth.uid()) and (select mh_private.is_active_student()))
  with check (user_id = (select auth.uid()) and (select mh_private.is_active_student()));

revoke all on public.mh_teachers, public.mh_students, public.mh_records, public.mh_settings from anon, authenticated;
grant select on public.mh_teachers, public.mh_students to authenticated;
grant select, insert, update on public.mh_records to authenticated;

create function mh_private.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger mh_records_touch before insert or update on public.mh_records
  for each row execute function mh_private.touch();

-- Sign-up lock: an account can only be made with the role the mh-admin function sets.
-- Public sign-up through the publishable key is refused. (Only for a project used by the Maths Hub alone.)
create function mh_private.block_signups() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.raw_app_meta_data ->> 'mh_role', '') not in ('teacher', 'student') then
    raise exception 'Sign-ups are closed. Ask your teacher for an account.';
  end if;
  return new;
end $$;
revoke all on function mh_private.block_signups() from public, anon, authenticated;
create trigger mh_block_signups before insert on auth.users
  for each row execute function mh_private.block_signups();
