-- =========================================================
-- Статистика відвідування сайту (Любе Авто Мостиська)
-- Виконайте цей скрипт у Supabase Dashboard -> SQL Editor.
-- Скрипт безпечний для повторного запуску (ідемпотентний).
-- =========================================================

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table if not exists private.site_analytics_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  kyiv_date date not null default ((now() at time zone 'Europe/Kyiv')::date),
  event_type text not null check (event_type in ('page_view', 'car_view', 'contact_click')),
  page text not null default '',
  car_id text not null default '',
  car_title text not null default '',
  contact_channel text not null default '',
  visitor_id text not null,
  session_id text not null,
  device_type text not null default 'desktop' check (device_type in ('mobile', 'tablet', 'desktop')),
  source_host text not null default ''
);

alter table private.site_analytics_events enable row level security;

create index if not exists site_analytics_events_date_type_idx
  on private.site_analytics_events (kyiv_date desc, event_type);

create index if not exists site_analytics_events_visitor_idx
  on private.site_analytics_events (visitor_id, kyiv_date);

create index if not exists site_analytics_events_car_idx
  on private.site_analytics_events (car_id, kyiv_date desc)
  where car_id <> '';

create index if not exists site_analytics_events_session_recent_idx
  on private.site_analytics_events (session_id, event_type, occurred_at desc);

create index if not exists site_analytics_events_occurred_at_idx
  on private.site_analytics_events (occurred_at desc);

create index if not exists site_analytics_events_session_page_idx
  on private.site_analytics_events (kyiv_date desc, session_id, id asc)
  where event_type = 'page_view';

create or replace function public.track_site_event(
  p_event_type text,
  p_page text default '',
  p_car_id text default '',
  p_car_title text default '',
  p_contact_channel text default '',
  p_visitor_id text default '',
  p_session_id text default '',
  p_device_type text default 'desktop',
  p_source_host text default ''
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_type text := lower(btrim(coalesce(p_event_type, '')));
  v_page text := left(lower(btrim(coalesce(p_page, ''))), 40);
  v_car_id text := left(btrim(coalesce(p_car_id, '')), 120);
  v_car_title text := left(btrim(regexp_replace(coalesce(p_car_title, ''), '[[:cntrl:]]+', '', 'g')), 160);
  v_channel text := left(lower(btrim(coalesce(p_contact_channel, ''))), 40);
  v_visitor text := left(btrim(coalesce(p_visitor_id, '')), 80);
  v_session text := left(btrim(coalesce(p_session_id, '')), 80);
  v_device text := lower(btrim(coalesce(p_device_type, 'desktop')));
  v_source text := left(btrim(regexp_replace(coalesce(p_source_host, ''), '[[:cntrl:]]+', '', 'g')), 80);
  v_db_title text;
begin
  if v_event_type not in ('page_view', 'car_view', 'contact_click') then
    return false;
  end if;

  if length(v_visitor) < 6 or length(v_session) < 6 then
    return false;
  end if;

  if v_visitor !~ '^[A-Za-z0-9_-]+$' or v_session !~ '^[A-Za-z0-9_-]+$' then
    return false;
  end if;

  if v_device not in ('mobile', 'tablet', 'desktop') then
    v_device := 'desktop';
  end if;

  if v_event_type = 'page_view' then
    if v_page = '' then
      v_page := 'lot';
    end if;
    if v_page not in ('lot', 'transit', 'about', 'calculator') then
      return false;
    end if;
    v_car_id := '';
    v_car_title := '';
    v_channel := '';
  else
    if v_page not in ('', 'lot', 'transit', 'about', 'calculator') then
      v_page := '';
    end if;
    v_source := '';
  end if;

  if v_event_type = 'contact_click' then
    if v_channel = '' then
      v_channel := 'phone';
    end if;
    if v_channel not in ('phone', 'phone2', 'telegram') then
      return false;
    end if;
  else
    v_channel := '';
  end if;

  if v_car_id <> '' and v_car_id !~ '^[A-Za-z0-9._-]+$' then
    return false;
  end if;

  if v_event_type = 'car_view' then
    if v_car_id = '' then
      return false;
    end if;
    if exists (select 1 from public.cars limit 1) then
      select coalesce(nullif(btrim(c.title), ''), v_car_title)
        into v_db_title
      from public.cars c
      where c.id = v_car_id
        and lower(btrim(coalesce(c.status, ''))) not in ('архів', 'продано');
      if not found then
        return false;
      end if;
      v_car_title := left(v_db_title, 160);
    end if;
  elsif v_event_type = 'contact_click' and v_car_id <> '' then
    if exists (select 1 from public.cars limit 1) then
      select coalesce(nullif(btrim(c.title), ''), v_car_title)
        into v_db_title
      from public.cars c
      where c.id = v_car_id;
      if not found then
        v_car_id := '';
        v_car_title := '';
      else
        v_car_title := left(v_db_title, 160);
      end if;
    end if;
  end if;

  if v_source <> '' and v_source !~ '^[A-Za-z0-9А-Яа-яІіЇїЄєҐґ ._-]{1,80}$' then
    v_source := '';
  end if;

  if exists (
    select 1
    from private.site_analytics_events e
    where e.session_id = v_session
      and e.event_type = v_event_type
      and e.page = v_page
      and e.car_id = v_car_id
      and e.contact_channel = v_channel
      and e.occurred_at >= now() - interval '15 seconds'
  ) then
    return false;
  end if;

  if (
    select count(*)
    from (
      select 1
      from private.site_analytics_events e
      where e.session_id = v_session
        and e.occurred_at >= now() - interval '1 hour'
      limit 120
    ) s
  ) >= 120 then
    return false;
  end if;

  if (
    select count(*)
    from (
      select 1
      from private.site_analytics_events e
      where e.occurred_at >= now() - interval '1 hour'
      limit 3000
    ) g
  ) >= 3000 then
    return false;
  end if;

  insert into private.site_analytics_events (
    event_type,
    page,
    car_id,
    car_title,
    contact_channel,
    visitor_id,
    session_id,
    device_type,
    source_host
  )
  values (
    v_event_type,
    v_page,
    v_car_id,
    v_car_title,
    v_channel,
    v_visitor,
    v_session,
    v_device,
    v_source
  );

  return true;
end;
$$;

create or replace function public.admin_get_site_analytics(p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Kyiv')::date;
  v_days integer := greatest(1, least(coalesce(p_days, 30), 3650));
  v_since date;
  v_chart_days integer;
  v_chart_since date;
  v_summary jsonb;
  v_period jsonb;
  v_daily jsonb;
  v_pages jsonb;
  v_devices jsonb;
  v_sources jsonb;
  v_top_cars jsonb;
  v_channels jsonb;
begin
  if not private.is_lube_admin() then
    raise exception 'Access denied' using errcode = '42501';
  end if;

  v_since := case when v_days >= 3650 then date '1970-01-01' else v_today - (v_days - 1) end;
  v_chart_days := case when v_days = 1 then 7 when v_days > 30 then 30 else v_days end;
  v_chart_since := v_today - (v_chart_days - 1);

  select jsonb_build_object(
    'today', jsonb_build_object(
      'visitors', count(distinct visitor_id) filter (where kyiv_date = v_today),
      'sessions', count(distinct session_id) filter (where kyiv_date = v_today),
      'pageViews', count(*) filter (where kyiv_date = v_today and event_type = 'page_view'),
      'carViews', count(*) filter (where kyiv_date = v_today and event_type = 'car_view'),
      'contactClicks', count(*) filter (where kyiv_date = v_today and event_type = 'contact_click')
    ),
    'days7', jsonb_build_object(
      'visitors', count(distinct visitor_id) filter (where kyiv_date >= v_today - 6),
      'sessions', count(distinct session_id) filter (where kyiv_date >= v_today - 6),
      'pageViews', count(*) filter (where kyiv_date >= v_today - 6 and event_type = 'page_view'),
      'carViews', count(*) filter (where kyiv_date >= v_today - 6 and event_type = 'car_view'),
      'contactClicks', count(*) filter (where kyiv_date >= v_today - 6 and event_type = 'contact_click')
    ),
    'days30', jsonb_build_object(
      'visitors', count(distinct visitor_id) filter (where kyiv_date >= v_today - 29),
      'sessions', count(distinct session_id) filter (where kyiv_date >= v_today - 29),
      'pageViews', count(*) filter (where kyiv_date >= v_today - 29 and event_type = 'page_view'),
      'carViews', count(*) filter (where kyiv_date >= v_today - 29 and event_type = 'car_view'),
      'contactClicks', count(*) filter (where kyiv_date >= v_today - 29 and event_type = 'contact_click')
    ),
    'allTime', jsonb_build_object(
      'visitors', count(distinct visitor_id),
      'sessions', count(distinct session_id),
      'pageViews', count(*) filter (where event_type = 'page_view'),
      'carViews', count(*) filter (where event_type = 'car_view'),
      'contactClicks', count(*) filter (where event_type = 'contact_click')
    )
  )
  into v_summary
  from private.site_analytics_events;

  with active_visitors as (
    select distinct visitor_id
    from private.site_analytics_events
    where kyiv_date >= v_since
  ),
  visitor_history as (
    select
      e.visitor_id,
      min(e.kyiv_date) as first_date,
      count(distinct e.session_id) as total_sessions
    from private.site_analytics_events e
    join active_visitors a on a.visitor_id = e.visitor_id
    group by e.visitor_id
  ),
  period_totals as (
    select
      count(distinct visitor_id) as visitors,
      count(distinct session_id) as sessions,
      count(*) filter (where event_type = 'page_view') as page_views,
      count(*) filter (where event_type = 'car_view') as car_views,
      count(*) filter (where event_type = 'contact_click') as contact_clicks
    from private.site_analytics_events
    where kyiv_date >= v_since
  )
  select jsonb_build_object(
    'days', v_days,
    'sinceDate', to_char(v_since, 'YYYY-MM-DD'),
    'todayDate', to_char(v_today, 'YYYY-MM-DD'),
    'visitors', coalesce((select visitors from period_totals), 0),
    'newVisitors', coalesce((select count(*) from visitor_history where first_date >= v_since and total_sessions <= 1), 0),
    'returningVisitors', coalesce((select count(*) from visitor_history where first_date < v_since or total_sessions > 1), 0),
    'sessions', coalesce((select sessions from period_totals), 0),
    'pageViews', coalesce((select page_views from period_totals), 0),
    'carViews', coalesce((select car_views from period_totals), 0),
    'contactClicks', coalesce((select contact_clicks from period_totals), 0)
  )
  into v_period;

  with days_series as (
    select d::date as day
    from generate_series(v_chart_since, v_today, interval '1 day') as d
  ),
  daily_agg as (
    select
      kyiv_date as day,
      count(distinct visitor_id) as visitors,
      count(distinct session_id) as sessions,
      count(*) filter (where event_type = 'page_view') as page_views,
      count(*) filter (where event_type = 'car_view') as car_views,
      count(*) filter (where event_type = 'contact_click') as contact_clicks
    from private.site_analytics_events
    where kyiv_date >= v_chart_since
    group by kyiv_date
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'date', to_char(ds.day, 'YYYY-MM-DD'),
      'visitors', coalesce(da.visitors, 0),
      'sessions', coalesce(da.sessions, 0),
      'pageViews', coalesce(da.page_views, 0),
      'carViews', coalesce(da.car_views, 0),
      'contactClicks', coalesce(da.contact_clicks, 0)
    ) order by ds.day asc
  ), '[]'::jsonb)
  into v_daily
  from days_series ds
  left join daily_agg da on da.day = ds.day;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'page', sub.page_key,
      'views', sub.views,
      'visitors', sub.visitors
    ) order by sub.views desc, sub.visitors desc
  ), '[]'::jsonb)
  into v_pages
  from (
    select
      case when page = '' then 'lot' else page end as page_key,
      count(*) as views,
      count(distinct visitor_id) as visitors
    from private.site_analytics_events
    where kyiv_date >= v_since
      and event_type = 'page_view'
    group by case when page = '' then 'lot' else page end
  ) sub;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'device', sub.device_type,
      'visitors', sub.visitors,
      'sessions', sub.sessions
    ) order by sub.visitors desc, sub.sessions desc
  ), '[]'::jsonb)
  into v_devices
  from (
    select
      device_type,
      count(distinct visitor_id) as visitors,
      count(distinct session_id) as sessions
    from private.site_analytics_events
    where kyiv_date >= v_since
    group by device_type
  ) sub;

  with period_sessions as (
    select
      session_id,
      min(visitor_id) as visitor_id,
      coalesce(
        (array_agg(source_host order by id asc) filter (where source_host <> ''))[1],
        'Прямий перехід'
      ) as source_name
    from private.site_analytics_events
    where kyiv_date >= v_since
      and event_type = 'page_view'
    group by session_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'source', sub.source_name,
      'visitors', sub.visitors,
      'sessions', sub.sessions
    ) order by sub.sessions desc, sub.visitors desc
  ), '[]'::jsonb)
  into v_sources
  from (
    select
      source_name,
      count(distinct visitor_id) as visitors,
      count(*) as sessions
    from period_sessions
    group by source_name
    order by sessions desc, visitors desc
    limit 8
  ) sub;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'carId', sub.car_id,
      'carTitle', sub.car_title,
      'views', sub.views,
      'visitors', sub.visitors
    ) order by sub.views desc, sub.visitors desc
  ), '[]'::jsonb)
  into v_top_cars
  from (
    select
      e.car_id,
      coalesce(nullif(max(c.title), ''), max(e.car_title), e.car_id) as car_title,
      count(*) as views,
      count(distinct e.visitor_id) as visitors
    from private.site_analytics_events e
    left join public.cars c on c.id = e.car_id
    where e.kyiv_date >= v_since
      and e.event_type = 'car_view'
      and e.car_id <> ''
    group by e.car_id
    order by views desc, visitors desc
    limit 10
  ) sub;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'channel', sub.channel_name,
      'clicks', sub.clicks,
      'visitors', sub.visitors
    ) order by sub.clicks desc
  ), '[]'::jsonb)
  into v_channels
  from (
    select
      case when contact_channel = '' then 'phone' else contact_channel end as channel_name,
      count(*) as clicks,
      count(distinct visitor_id) as visitors
    from private.site_analytics_events
    where kyiv_date >= v_since
      and event_type = 'contact_click'
    group by case when contact_channel = '' then 'phone' else contact_channel end
  ) sub;

  return jsonb_build_object(
    'summary', v_summary,
    'period', v_period,
    'daily', v_daily,
    'pages', v_pages,
    'devices', v_devices,
    'sources', v_sources,
    'topCars', v_top_cars,
    'channels', v_channels
  );
end;
$$;

create or replace function public.admin_get_car_view_counts()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not private.is_lube_admin() then
    raise exception 'Access denied' using errcode = '42501';
  end if;

  select coalesce(jsonb_object_agg(
    sub.car_id,
    jsonb_build_object(
      'views', sub.views,
      'visitors', sub.visitors,
      'contacts', sub.contacts
    )
  ), '{}'::jsonb)
  into v_result
  from (
    select
      car_id,
      count(*) filter (where event_type = 'car_view') as views,
      count(distinct visitor_id) filter (where event_type = 'car_view') as visitors,
      count(*) filter (where event_type = 'contact_click') as contacts
    from private.site_analytics_events
    where car_id <> ''
      and event_type in ('car_view', 'contact_click')
    group by car_id
  ) sub;

  return coalesce(v_result, '{}'::jsonb);
end;
$$;

create or replace function public.admin_reset_site_analytics()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_lube_admin() then
    raise exception 'Access denied' using errcode = '42501';
  end if;

  truncate table private.site_analytics_events restart identity;
  return true;
end;
$$;

revoke all on function public.track_site_event(text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.track_site_event(text, text, text, text, text, text, text, text, text) to anon, authenticated;

revoke all on function public.admin_get_site_analytics(integer) from public, anon;
grant execute on function public.admin_get_site_analytics(integer) to authenticated;

revoke all on function public.admin_get_car_view_counts() from public, anon;
grant execute on function public.admin_get_car_view_counts() to authenticated;

revoke all on function public.admin_reset_site_analytics() from public, anon;
grant execute on function public.admin_reset_site_analytics() to authenticated;

create or replace function private.cleanup_old_analytics_events(p_keep_days integer default 365)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_keep integer := greatest(30, least(coalesce(p_keep_days, 365), 3650));
  v_deleted bigint := 0;
begin
  if current_user <> 'postgres' and not private.is_lube_admin() then
    raise exception 'Access denied' using errcode = '42501';
  end if;

  delete from private.site_analytics_events
  where occurred_at < now() - make_interval(days => v_keep);

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function private.cleanup_old_analytics_events(integer) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    if exists (select 1 from cron.job where jobname = 'lubeavto_cleanup_analytics') then
      perform cron.unschedule('lubeavto_cleanup_analytics');
    end if;
    perform cron.schedule(
      'lubeavto_cleanup_analytics',
      '25 3 * * *',
      $cron$select private.cleanup_old_analytics_events(365);$cron$
    );
  end if;
exception when others then
  null;
end $$;

notify pgrst, 'reload schema';
