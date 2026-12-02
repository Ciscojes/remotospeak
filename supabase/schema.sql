-- ============================================================================
-- RemotoSpeak — Esquema PostgreSQL + RLS + Control de Cuotas en Servidor
-- Optimizado según Supabase Security & Postgres Best Practices (2026)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Tabla de perfiles y cuotas Freemium / Pro
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  diagnostic_used integer not null default 0,
  daily_date date not null default current_date,
  daily_used integer not null default 0,
  week_start_date date not null default date_trunc('week', current_date)::date,
  weekly_used integer not null default 0,
  total_evaluated integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tabla de historial de prácticas evaluadas
create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null,
  mode text not null check (mode in ('interview', 'daily_work')),
  scenario_id text not null,
  scenario_title text not null,
  question_index integer not null default 1,
  question jsonb not null,
  evaluation jsonb not null,
  overall_score integer not null check (overall_score >= 0 and overall_score <= 100),
  created_at timestamptz not null default now()
);

create index if not exists idx_practice_attempts_user_created
  on public.practice_attempts(user_id, created_at desc);

-- 3. Tabla de Frases Guardadas ("Cheat Sheet")
create table if not exists public.saved_phrases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  english text not null,
  spanish_meaning text not null,
  context_tag text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_phrases_user_created
  on public.saved_phrases(user_id, created_at desc);

-- ============================================================================
-- Permisos explícitos de Data API (principio de mínimo privilegio)
-- ============================================================================
revoke all on public.profiles from anon, public;
revoke all on public.practice_attempts from anon, public;
revoke all on public.saved_phrases from anon, public;

grant select on public.profiles to authenticated;
grant select, insert on public.practice_attempts to authenticated;
grant select, insert, delete on public.saved_phrases to authenticated;

-- ============================================================================
-- Row Level Security (RLS) con TO authenticated + (select auth.uid()) InitPlan
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.practice_attempts enable row level security;
alter table public.saved_phrases enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can read own attempts" on public.practice_attempts;
create policy "Users can read own attempts"
  on public.practice_attempts for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own attempts" on public.practice_attempts;
create policy "Users can insert own attempts"
  on public.practice_attempts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can read own phrases" on public.saved_phrases;
create policy "Users can read own phrases"
  on public.saved_phrases for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own phrases" on public.saved_phrases;
create policy "Users can insert own phrases"
  on public.saved_phrases for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own phrases" on public.saved_phrases;
create policy "Users can delete own phrases"
  on public.saved_phrases for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- Trigger automático: crear fila en public.profiles al registrarse en Auth
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- Función RPC atómica para consumir 1 evaluación validando límites en servidor
-- ============================================================================
create or replace function public.consume_evaluation_quota(
  p_free_diagnostic_limit integer default 3,
  p_pro_daily_limit integer default 15,
  p_pro_weekly_limit integer default 75
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_today date := current_date;
  v_week date := date_trunc('week', current_date)::date;
begin
  if v_uid is null then
    return jsonb_build_object('allowed', false, 'reason', 'unauthenticated');
  end if;

  insert into public.profiles (id)
  values (v_uid)
  on conflict (id) do nothing;

  select * into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if v_profile.daily_date <> v_today then
    v_profile.daily_date := v_today;
    v_profile.daily_used := 0;
  end if;

  if v_profile.week_start_date <> v_week then
    v_profile.week_start_date := v_week;
    v_profile.weekly_used := 0;
  end if;

  if v_profile.plan = 'free' then
    if v_profile.diagnostic_used >= p_free_diagnostic_limit then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'diagnostic_completed',
        'plan', v_profile.plan,
        'diagnostic_used', v_profile.diagnostic_used
      );
    end if;
  else
    if v_profile.daily_used >= p_pro_daily_limit then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'daily_limit_reached',
        'plan', v_profile.plan,
        'daily_used', v_profile.daily_used
      );
    end if;

    if v_profile.weekly_used >= p_pro_weekly_limit then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'weekly_limit_reached',
        'plan', v_profile.plan,
        'weekly_used', v_profile.weekly_used
      );
    end if;
  end if;

  update public.profiles
  set
    diagnostic_used = case
      when plan = 'free' then least(p_free_diagnostic_limit, v_profile.diagnostic_used + 1)
      else v_profile.diagnostic_used
    end,
    daily_date = v_profile.daily_date,
    daily_used = v_profile.daily_used + 1,
    week_start_date = v_profile.week_start_date,
    weekly_used = v_profile.weekly_used + 1,
    total_evaluated = v_profile.total_evaluated + 1,
    updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object(
    'allowed', true,
    'plan', v_profile.plan,
    'diagnostic_used', v_profile.diagnostic_used,
    'daily_used', v_profile.daily_used,
    'weekly_used', v_profile.weekly_used,
    'total_evaluated', v_profile.total_evaluated
  );
end;
$$;

revoke execute on function public.consume_evaluation_quota(integer, integer, integer) from public, anon;
grant execute on function public.consume_evaluation_quota(integer, integer, integer) to authenticated;
