-- Sign-up funnel: every visitor's path from first visit to paying.
-- Visitors and the first time each reached a step. Only the server
-- (service role) reads or writes these; the admin and founder pages show the
-- results through funnel_report() and funnel_journeys().
-- Safe to run more than once.

create table if not exists public.funnel_visitors (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{16,40}$'),
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  first_path text not null default '',
  last_path text not null default '',
  referrer text not null default '',
  source text not null default 'direct' check (source in ('ads','search','social','email','referral','direct')),
  utm_source text, utm_medium text, utm_campaign text, utm_content text,
  device text not null default 'desktop' check (device in ('mobile','tablet','desktop')),
  country text,
  pages integer not null default 0,
  user_id uuid references auth.users(id) on delete set null
);
create index if not exists funnel_visitors_first_seen on public.funnel_visitors (first_seen desc);
create index if not exists funnel_visitors_last_seen on public.funnel_visitors (last_seen desc);
create index if not exists funnel_visitors_user on public.funnel_visitors (user_id);

create table if not exists public.funnel_events (
  visitor_id text not null references public.funnel_visitors(id) on delete cascade,
  step text not null check (step ~ '^[a-z_]{2,30}$'),
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  times integer not null default 1,
  detail text not null default '',
  primary key (visitor_id, step)
);
create index if not exists funnel_events_step on public.funnel_events (step, first_at);

alter table public.funnel_visitors enable row level security;
alter table public.funnel_events enable row level security;
revoke all on public.funnel_visitors, public.funnel_events from anon, authenticated;

-- one page view or action. p_meta (used the first time a visitor is seen):
-- path, referrer, source, utm_*, device, country
create or replace function public.funnel_track(p_vid text, p_step text, p_meta jsonb default '{}'::jsonb, p_user uuid default null, p_detail text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_path text := left(coalesce(p_meta->>'path', ''), 300);
begin
  if p_vid is null or p_vid !~ '^[A-Za-z0-9_-]{16,40}$' or p_step !~ '^[a-z_]{2,30}$' then return; end if;
  insert into funnel_visitors as v (id, first_path, last_path, referrer, source, utm_source, utm_medium, utm_campaign, utm_content, device, country, pages, user_id)
  values (p_vid, v_path, v_path, left(coalesce(p_meta->>'referrer', ''), 300),
    case when p_meta->>'source' in ('ads','search','social','email','referral','direct') then p_meta->>'source' else 'direct' end,
    left(p_meta->>'utm_source', 120), left(p_meta->>'utm_medium', 120), left(p_meta->>'utm_campaign', 120), left(p_meta->>'utm_content', 120),
    case when p_meta->>'device' in ('mobile','tablet','desktop') then p_meta->>'device' else 'desktop' end,
    case when p_meta->>'country' ~ '^[A-Z]{2}$' then p_meta->>'country' end,
    case when p_step = 'visit' then 1 else 0 end, p_user)
  on conflict (id) do update set
    last_seen = now(),
    last_path = case when v_path <> '' then v_path else v.last_path end,
    pages = v.pages + case when p_step = 'visit' then 1 else 0 end,
    user_id = coalesce(p_user, v.user_id);
  insert into funnel_events as e (visitor_id, step, detail) values (p_vid, p_step, left(coalesce(p_detail, ''), 200))
  on conflict (visitor_id, step) do update set last_at = now(), times = e.times + 1,
    detail = case when excluded.detail <> '' then excluded.detail else e.detail end;
end $$;

-- how far each visitor got. Steps, in order:
--  1 visit  2 signup_view  3 signup_submitted (form or Google)  4 account_created
--  5 setup_started (business made)  6 setup_done (onboarded)  7 first_document
--  8 first_sent  9 first_payment (a customer paid them)  10 upgraded (paid Usetally)
drop function if exists public.funnel_progress(timestamptz, timestamptz, text, text);
create function public.funnel_progress(p_from timestamptz, p_to timestamptz, p_source text default null, p_device text default null)
returns table (visitor_id text, user_id uuid, first_seen timestamptz, last_seen timestamptz, source text, device text, country text,
  first_path text, last_path text, pages integer, referrer text, utm_campaign text, utm_content text, furthest integer, steps jsonb, email text)
language sql stable security definer set search_path = public as $$
  with v as (
    select * from funnel_visitors
    where first_seen >= p_from and first_seen < p_to
      and (p_source is null or source = p_source) and (p_device is null or device = p_device)
  ), ev as (
    select e.visitor_id, jsonb_object_agg(e.step, jsonb_build_object('at', e.first_at, 'times', e.times, 'detail', e.detail)) as steps
    from funnel_events e join v on v.id = e.visitor_id group by e.visitor_id
  ), biz as (
    select v.id as visitor_id,
      min(b.created_at) as setup_started, min(b.onboarded_at) as setup_done,
      (select min(d.created_at) from documents d where d.business_id = any(array_agg(b.id))) as first_document,
      (select min(d.sent_at) from documents d where d.business_id = any(array_agg(b.id))) as first_sent,
      (select min(p.created_at) from payments p where p.business_id = any(array_agg(b.id))) as first_payment,
      (select min(s.created_at) from subscription_payments s where s.business_id = any(array_agg(b.id)) and s.amount_minor > 0) as upgraded
    from v join businesses b on b.created_by = v.user_id where v.user_id is not null group by v.id
  ), u as (
    select v.id as visitor_id, coalesce(ev.steps, '{}'::jsonb)
      || jsonb_strip_nulls(jsonb_build_object(
        'setup_started', case when biz.setup_started is not null then jsonb_build_object('at', biz.setup_started) end,
        'setup_done', case when biz.setup_done is not null then jsonb_build_object('at', biz.setup_done) end,
        'first_document', case when biz.first_document is not null then jsonb_build_object('at', biz.first_document) end,
        'first_sent', case when biz.first_sent is not null then jsonb_build_object('at', biz.first_sent) end,
        'first_payment', case when biz.first_payment is not null then jsonb_build_object('at', biz.first_payment) end,
        'upgraded', case when biz.upgraded is not null then jsonb_build_object('at', biz.upgraded) end)) as steps
    from v left join ev on ev.visitor_id = v.id left join biz on biz.visitor_id = v.id
  )
  select v.id, v.user_id, v.first_seen, v.last_seen, v.source, v.device, v.country, v.first_path, v.last_path, v.pages, v.referrer, v.utm_campaign, v.utm_content,
    case
      when u.steps ? 'upgraded' then 10 when u.steps ? 'first_payment' then 9 when u.steps ? 'first_sent' then 8
      when u.steps ? 'first_document' then 7 when u.steps ? 'setup_done' then 6 when u.steps ? 'setup_started' then 5
      when u.steps ? 'account_created' or (v.user_id is not null and not u.steps ? 'logged_in') then 4
      when u.steps ? 'signup_submitted' or u.steps ? 'google_clicked' then 3
      when u.steps ? 'signup_view' then 2 else 1 end,
    u.steps, au.email::text
  from v join u on u.visitor_id = v.id left join auth.users au on au.id = v.user_id
$$;

revoke all on function public.funnel_track(text, text, jsonb, uuid, text) from public, anon, authenticated;
revoke all on function public.funnel_progress(timestamptz, timestamptz, text, text) from public, anon, authenticated;
grant execute on function public.funnel_track(text, text, jsonb, uuid, text) to service_role;
grant execute on function public.funnel_progress(timestamptz, timestamptz, text, text) to service_role;

-- keep it small: anonymous visitors are forgotten after 180 days
create or replace function public.funnel_cleanup() returns integer language sql security definer set search_path = public as $$
  with d as (delete from funnel_visitors where user_id is null and last_seen < now() - interval '180 days' returning 1) select count(*)::int from d
$$;
revoke all on function public.funnel_cleanup() from public, anon, authenticated;
grant execute on function public.funnel_cleanup() to service_role;
