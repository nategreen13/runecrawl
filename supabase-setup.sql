-- Run once in your Supabase SQL Editor (https://supabase.com -> SQL Editor -> New Query)

create table if not exists public.runecrawl_accounts (
  username_key text primary key,
  username text not null,
  pass_hash text not null,
  locked_avatar text not null default 'hero',
  skin_locked boolean not null default true,
  runs jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Keep direct table reads/writes closed to anon; all access goes through password-checked RPCs
alter table public.runecrawl_accounts enable row level security;

create or replace function public.rc_register(p_username text, p_pass_hash text, p_avatar text default 'hero')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text := lower(trim(coalesce(p_username, '')));
  v_name text := trim(coalesce(p_username, ''));
  v_row public.runecrawl_accounts;
begin
  if length(v_key) < 2 or length(coalesce(p_pass_hash, '')) < 4 then
    return jsonb_build_object('ok', false, 'error', 'Invalid username or password.');
  end if;
  if exists (select 1 from public.runecrawl_accounts where username_key = v_key) then
    return jsonb_build_object('ok', false, 'error', 'That username already exists — try LOG IN.');
  end if;
  insert into public.runecrawl_accounts (username_key, username, pass_hash, locked_avatar, skin_locked, runs)
  values (v_key, v_name, p_pass_hash, coalesce(nullif(p_avatar, ''), 'hero'), true, '[]'::jsonb)
  returning * into v_row;
  return jsonb_build_object(
    'ok', true,
    'account', jsonb_build_object(
      'username', v_row.username,
      'lockedAvatar', v_row.locked_avatar,
      'skinLocked', v_row.skin_locked,
      'runs', v_row.runs
    )
  );
end;
$$;

create or replace function public.rc_login(p_username text, p_pass_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text := lower(trim(coalesce(p_username, '')));
  v_row public.runecrawl_accounts;
begin
  select * into v_row from public.runecrawl_accounts where username_key = v_key;
  if not found or v_row.pass_hash <> coalesce(p_pass_hash, '') then
    return jsonb_build_object('ok', false, 'error', 'Invalid username or password.');
  end if;
  return jsonb_build_object(
    'ok', true,
    'account', jsonb_build_object(
      'username', v_row.username,
      'lockedAvatar', v_row.locked_avatar,
      'skinLocked', v_row.skin_locked,
      'runs', v_row.runs
    )
  );
end;
$$;

create or replace function public.rc_update_profile(
  p_username text,
  p_pass_hash text,
  p_locked_avatar text,
  p_skin_locked boolean,
  p_runs jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text := lower(trim(coalesce(p_username, '')));
  v_row public.runecrawl_accounts;
begin
  update public.runecrawl_accounts
  set locked_avatar = coalesce(nullif(p_locked_avatar, ''), locked_avatar),
      skin_locked = coalesce(p_skin_locked, skin_locked),
      runs = coalesce(p_runs, runs),
      updated_at = now()
  where username_key = v_key and pass_hash = coalesce(p_pass_hash, '')
  returning * into v_row;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Unauthorized or account missing.');
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.rc_register(text, text, text) to anon, authenticated;
grant execute on function public.rc_login(text, text) to anon, authenticated;
grant execute on function public.rc_update_profile(text, text, text, boolean, jsonb) to anon, authenticated;
