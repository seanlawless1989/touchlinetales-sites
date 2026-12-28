-- Sites made at sign-up (3 Dec 2026). Runs in the shared Supabase project (elqwksyqwezhkekdqivn). Safe to re-run.
--
-- When a coach types their team name and email on touchlinetales.club (home page "Try it now", /try/, or "Start a new
-- team" in the app), the tt-new-site edge function (nayfcu9 supabase/functions/tt-new-site) gives them a real site there
-- and then: a spare team schema from this list, them on its coaches list, and a folder /<slug>/ in this repository.
--
-- Spare schemas are made ahead of time (tt_team_01, tt_team_02, ... from nayfcu9 tools/team_schema_sql.py) because each
-- one has to be ticked in Project Settings > Data API > Exposed schemas before a site can use it, and only a person can
-- do that. Each spare gets a row here with status 'spare'. A new sign-up takes the first spare one.
-- Every tt_team_NN schema is a team schema like any other: run each new numbered SQL file on it too.
create table if not exists public.tt_sites(
  schema     text primary key check (schema ~ '^tt_team_[0-9]{2,3}$'),
  slug       text unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),  -- the folder: touchlinetales.club/<slug>/
  team       text check (length(team) <= 80),
  email      text check (length(email) <= 200),
  sport      text,
  lead_id    bigint,                    -- the sign-up in tt_leads
  ip_hash    text,                      -- sha-256 of the visitor's address, for the daily limit only
  app_code   text,                      -- the team's code for the Touchline Tales app (app/codes.json)
  invite     text,                      -- the one-off coach link code the founder is sent to first
  status     text not null default 'spare' check (status in ('spare', 'building', 'live', 'failed', 'removed')),
  error      text,
  created_at timestamptz,
  live_at    timestamptz
);
alter table public.tt_sites enable row level security;   -- no policies: only the edge function and the owner page's function read it
revoke all on public.tt_sites from anon, authenticated;

-- Take the first spare schema for a new team and set it up: the coach, Team setup's starting settings (the site opens on
-- Team setup, only coaches see it until they press Done), the match-alerts settings and a coach invite for the founder.
-- Returns the schema, or null when there are no spare ones left. Service role only (the edge function).
create or replace function public.tt_claim_site(p_slug text, p_team text, p_email text, p_sport text, p_lead bigint,
  p_ip text, p_settings jsonb, p_invite text) returns text
language plpgsql security definer set search_path = public as $$
declare s text; e text := lower(trim(p_email));
begin
  select schema into s from public.tt_sites where status = 'spare' order by schema limit 1 for update skip locked;
  if s is null then return null; end if;
  update public.tt_sites set slug = p_slug, team = left(p_team, 80), email = e, sport = p_sport, lead_id = p_lead,
    ip_hash = p_ip, invite = p_invite, status = 'building', error = null, created_at = now() where schema = s;
  execute format('insert into %I.coaches (email) values ($1) on conflict do nothing', s) using e;
  execute format('insert into %I.team_settings (id, settings, ready, updated, updated_by) values (1, $1, false, now(), $2)
    on conflict (id) do update set settings = excluded.settings, ready = false, updated = now(), updated_by = excluded.updated_by', s)
    using p_settings, 'touchlinetales';
  execute format('insert into %I.alert_team (id, settings) values (1, $1) on conflict (id) do update set settings = excluded.settings', s)
    using p_settings;
  execute format('insert into %I.coach_invites (code, note, made_by) values ($1, $2, $3) on conflict do nothing', s)
    using p_invite, 'Founder', 'touchlinetales';
  return s;
end $$;
revoke execute on function public.tt_claim_site(text, text, text, text, bigint, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.tt_claim_site(text, text, text, text, bigint, text, jsonb, text) to service_role;

-- A fresh coach invite for a site that's already made (the founder came back, or the first one was used up).
create or replace function public.tt_site_invite(p_schema text, p_invite text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.tt_sites where schema = p_schema and status in ('building', 'live')) then return; end if;
  execute format('insert into %I.coach_invites (code, note, made_by) values ($1, $2, $3) on conflict do nothing', p_schema)
    using p_invite, 'Founder', 'touchlinetales';
  update public.tt_sites set invite = p_invite where schema = p_schema;
end $$;
revoke execute on function public.tt_site_invite(text, text) from public, anon, authenticated;
grant execute on function public.tt_site_invite(text, text) to service_role;

-- What the hourly check and the owner page need: how many spare schemas are left.
create or replace function public.tt_spare_sites() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.tt_sites where status = 'spare';
$$;
revoke execute on function public.tt_spare_sites() from public, anon, authenticated;
grant execute on function public.tt_spare_sites() to service_role;

-- The owner page (touchlinetales.club/admin/): every site made at sign-up, and the spare schemas to leave off the page.
create or replace function public.tt_admin_sites() returns json
language sql stable security definer set search_path = '' as $$
  select case when public.tt_is_admin() then json_build_object(
    'sites', coalesce((select json_agg(json_build_object('schema', schema, 'slug', slug, 'team', team, 'status', status,
               'created_at', created_at, 'live_at', live_at) order by created_at) from public.tt_sites where status not in ('spare', 'removed')), '[]'::json),
    'spare', (select count(*) from public.tt_sites where status = 'spare'),
    'spare_list', coalesce((select json_agg(schema order by schema) from public.tt_sites where status = 'spare'), '[]'::json)) end;
$$;
revoke execute on function public.tt_admin_sites() from public, anon;
grant execute on function public.tt_admin_sites() to authenticated;

notify pgrst, 'reload schema';
