-- Скрипт налаштування безкоштовної захищеної бази Supabase для «Любе Авто Мостиська».

-- Окрема непублічна схема для списку менеджерів та функції перевірки доступу
create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated;

create table if not exists public.cars (
  id text primary key,
  brand text not null,
  model text not null,
  title text not null,
  year integer not null,
  mileage_thousand_km numeric not null default 0,
  mileage_text text not null default '',
  price_usd numeric not null default 0,
  old_price_usd numeric default null check (old_price_usd is null or old_price_usd >= 0),
  fuel text not null default 'Бензин',
  fuel_type text not null default 'petrol',
  engine_cc integer,
  engine_label text default '',
  transmission text default '',
  drive text default '',
  body_type text default '',
  vehicle_type text default 'passenger',
  color text default '',
  status text not null default 'В наявності',
  image text not null default '',
  images jsonb not null default '[]'::jsonb,
  description text default '',
  sort_order integer not null default 0,
  archived_at timestamptz default null,
  created_at timestamptz not null default now()
);

alter table public.cars add column if not exists old_price_usd numeric default null;
alter table public.cars add column if not exists archived_at timestamptz default null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'cars_old_price_usd_nonneg_chk'
  ) then
    alter table public.cars
      add constraint cars_old_price_usd_nonneg_chk
      check (old_price_usd is null or old_price_usd >= 0) not valid;
    alter table public.cars validate constraint cars_old_price_usd_nonneg_chk;
  end if;
exception when others then
  null;
end $$;

create table if not exists public.site_settings (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Таблиця дозволених email менеджерів у непублічній схемі private
create table if not exists private.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.cars enable row level security;
alter table public.site_settings enable row level security;
alter table private.admin_users enable row level security;

-- Перевірка прав менеджера (auth.uid + JWT email у private.admin_users)
create or replace function private.is_lube_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from private.admin_users
      where lower(email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
    );
$$;

revoke all on function private.is_lube_admin() from public;
grant execute on function private.is_lube_admin() to authenticated;

create or replace function public.check_lube_admin()
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.is_lube_admin();
$$;

revoke all on function public.check_lube_admin() from public, anon;
grant execute on function public.check_lube_admin() to authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.cars to anon, authenticated;
grant insert, update, delete on public.cars to authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;

drop policy if exists "Public read cars" on public.cars;
drop policy if exists "Admin read all cars" on public.cars;
drop policy if exists "Public read site_settings" on public.site_settings;
drop policy if exists "Authenticated manage cars" on public.cars;
drop policy if exists "Authenticated manage site_settings" on public.site_settings;
drop policy if exists "Admin manage cars" on public.cars;
drop policy if exists "Admin manage site_settings" on public.site_settings;
drop policy if exists "Admin insert cars" on public.cars;
drop policy if exists "Admin update cars" on public.cars;
drop policy if exists "Admin delete cars" on public.cars;
drop policy if exists "Admin insert site_settings" on public.site_settings;
drop policy if exists "Admin update site_settings" on public.site_settings;
drop policy if exists "Admin delete site_settings" on public.site_settings;

-- Публічне читання активних авто для відвідувачів (архівні та продані приховані)
create policy "Public read cars"
  on public.cars for select
  using (lower(btrim(coalesce(status, ''))) not in ('архів', 'продано'));

-- Менеджер бачить усі авто включно з архівом
create policy "Admin read all cars"
  on public.cars for select
  to authenticated
  using (private.is_lube_admin());

create policy "Public read site_settings"
  on public.site_settings for select
  using (true);

-- Запис, оновлення та видалення ЛИШЕ для менеджера з private.admin_users
create policy "Admin insert cars"
  on public.cars for insert
  to authenticated
  with check (private.is_lube_admin());

create policy "Admin update cars"
  on public.cars for update
  to authenticated
  using (private.is_lube_admin())
  with check (private.is_lube_admin());

create policy "Admin delete cars"
  on public.cars for delete
  to authenticated
  using (private.is_lube_admin());

create policy "Admin insert site_settings"
  on public.site_settings for insert
  to authenticated
  with check (private.is_lube_admin());

create policy "Admin update site_settings"
  on public.site_settings for update
  to authenticated
  using (private.is_lube_admin())
  with check (private.is_lube_admin());

create policy "Admin delete site_settings"
  on public.site_settings for delete
  to authenticated
  using (private.is_lube_admin());

-- Бакет для фото та відео авто (публічний на перегляд, до 50 МБ, лише фото/відео)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'car-photos',
  'car-photos',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read car photos" on storage.objects;
drop policy if exists "Authenticated upload car photos" on storage.objects;
drop policy if exists "Authenticated update car photos" on storage.objects;
drop policy if exists "Authenticated delete car photos" on storage.objects;
drop policy if exists "Admin upload car photos" on storage.objects;
drop policy if exists "Admin update car photos" on storage.objects;
drop policy if exists "Admin delete car photos" on storage.objects;

create policy "Public read car photos"
  on storage.objects for select
  using (bucket_id = 'car-photos');

create policy "Admin upload car photos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'car-photos' and private.is_lube_admin());

create policy "Admin update car photos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'car-photos' and private.is_lube_admin())
  with check (bucket_id = 'car-photos' and private.is_lube_admin());

create policy "Admin delete car photos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'car-photos' and private.is_lube_admin());

-- Приклад додавання email менеджера:
-- insert into private.admin_users (email) values ('manager@example.com') on conflict do nothing;

-- =========================================================
-- Автоматичне щоденне оновлення курсів валют (НБУ)
-- =========================================================
do $$
begin
  create extension if not exists pg_net with schema extensions;
exception when others then
  create extension if not exists pg_net;
end $$;
create extension if not exists pg_cron;

create table if not exists private.nbu_sync_state (
  id integer primary key default 1 check (id = 1),
  last_request_id bigint,
  last_applied_id bigint,
  last_error text,
  updated_at timestamptz not null default now()
);

alter table private.nbu_sync_state enable row level security;

insert into private.nbu_sync_state (id)
values (1)
on conflict (id) do nothing;

create or replace function private.request_nbu_rates_sync(p_force boolean default false)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  auto_enabled boolean;
  req_id bigint;
begin
  if current_user <> 'postgres' and not private.is_lube_admin() then
    raise exception 'Access denied' using errcode = '42501';
  end if;

  if not p_force then
    select coalesce((payload->>'ratesAutoSync')::boolean, true)
      into auto_enabled
    from public.site_settings
    where id = 'main';

    if coalesce(auto_enabled, true) is false then
      return null;
    end if;
  end if;

  select net.http_get(
    url := 'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json',
    timeout_milliseconds := 5000
  ) into req_id;

  insert into private.nbu_sync_state (id, last_request_id, updated_at)
  values (1, req_id, now())
  on conflict (id) do update
    set last_request_id = excluded.last_request_id,
        updated_at = now();

  return req_id;
end;
$$;

create or replace function private.apply_nbu_rates_sync(p_force boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req_id bigint;
  v_applied_id bigint;
  v_status integer;
  v_err text;
  v_content text;
  v_arr jsonb;
  v_usd numeric;
  v_eur numeric;
  v_date text;
  v_usd_rounded numeric;
  v_eur_usd numeric;
  v_auto boolean;
  v_updated_at text;
  v_patch jsonb;
begin
  if current_user <> 'postgres' and not private.is_lube_admin() then
    raise exception 'Access denied' using errcode = '42501';
  end if;

  select last_request_id, last_applied_id
    into v_req_id, v_applied_id
  from private.nbu_sync_state
  where id = 1;

  if v_req_id is null then
    return jsonb_build_object('status', 'idle');
  end if;

  if not p_force and v_req_id = coalesce(v_applied_id, 0) then
    return jsonb_build_object('status', 'already_applied');
  end if;

  select status_code, error_msg, content
    into v_status, v_err, v_content
  from net._http_response
  where id = v_req_id;

  if not found then
    return jsonb_build_object('status', 'pending', 'requestId', v_req_id);
  end if;

  if v_status <> 200 or v_err is not null or v_content is null or left(ltrim(v_content), 1) <> '[' then
    v_err := coalesce(v_err, 'HTTP ' || coalesce(v_status::text, 'unknown'));
    update private.nbu_sync_state
    set last_applied_id = v_req_id,
        last_error = v_err,
        updated_at = now()
    where id = 1;
    return jsonb_build_object('status', 'error', 'error', v_err);
  end if;

  begin
    v_arr := v_content::jsonb;
    if jsonb_typeof(v_arr) <> 'array' then
      raise exception 'Expected JSON array from NBU';
    end if;

    select
      max(case when elem->>'cc' = 'USD' then (elem->>'rate')::numeric end),
      max(case when elem->>'cc' = 'EUR' then (elem->>'rate')::numeric end),
      max(case when elem->>'cc' = 'USD' then elem->>'exchangedate' end)
    into v_usd, v_eur, v_date
    from jsonb_array_elements(v_arr) as elem
    where elem->>'cc' in ('USD', 'EUR');
  exception when others then
    update private.nbu_sync_state
    set last_applied_id = v_req_id,
        last_error = 'Invalid JSON from NBU',
        updated_at = now()
    where id = 1;
    return jsonb_build_object('status', 'error', 'error', 'Invalid JSON from NBU');
  end;

  if v_usd is null or v_eur is null or v_usd < 10 or v_usd > 200 or v_eur < 10 or v_eur > 250 then
    update private.nbu_sync_state
    set last_applied_id = v_req_id,
        last_error = 'Out-of-bounds NBU rate',
        updated_at = now()
    where id = 1;
    return jsonb_build_object('status', 'error', 'error', 'Out-of-bounds NBU rate');
  end if;

  v_eur_usd := round(v_eur / v_usd, 5);
  if v_eur_usd < 0.5 or v_eur_usd > 2.5 then
    update private.nbu_sync_state
    set last_applied_id = v_req_id,
        last_error = 'Out-of-bounds cross rate',
        updated_at = now()
    where id = 1;
    return jsonb_build_object('status', 'error', 'error', 'Out-of-bounds cross rate');
  end if;

  v_usd_rounded := round(v_usd, 2);
  v_updated_at := to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');

  select coalesce((payload->>'ratesAutoSync')::boolean, true)
    into v_auto
  from public.site_settings
  where id = 'main';

  if p_force or coalesce(v_auto, true) then
    v_patch := jsonb_build_object(
      'rates', jsonb_build_object(
        'usdToUah', v_usd_rounded,
        'eurToUsd', v_eur_usd
      ),
      'ratesAutoSync', coalesce(v_auto, true),
      'ratesSource', 'НБУ',
      'ratesExchangeDate', coalesce(v_date, ''),
      'ratesUpdatedAt', v_updated_at
    );

    insert into public.site_settings (id, payload, updated_at)
    values ('main', v_patch, now())
    on conflict (id) do update
      set payload = coalesce(public.site_settings.payload, '{}'::jsonb) || v_patch,
          updated_at = now();
  end if;

  update private.nbu_sync_state
  set last_applied_id = v_req_id,
      last_error = null,
      updated_at = now()
  where id = 1;

  return jsonb_build_object(
    'status', 'applied',
    'usdToUah', v_usd_rounded,
    'eurToUsd', v_eur_usd,
    'exchangeDate', coalesce(v_date, ''),
    'source', 'НБУ',
    'updatedAt', v_updated_at
  );
end;
$$;

create or replace function private.request_nbu_rates()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.request_nbu_rates_sync(false);
end;
$$;

create or replace function private.apply_nbu_rates()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.apply_nbu_rates_sync(false);
end;
$$;

create or replace function public.admin_request_nbu_rates()
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not private.is_lube_admin() then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  return private.request_nbu_rates_sync(true);
end;
$$;

create or replace function public.admin_apply_nbu_rates()
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not private.is_lube_admin() then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  return private.apply_nbu_rates_sync(true);
end;
$$;

revoke all on function private.request_nbu_rates_sync(boolean) from public, anon;
grant execute on function private.request_nbu_rates_sync(boolean) to authenticated;
revoke all on function private.apply_nbu_rates_sync(boolean) from public, anon;
grant execute on function private.apply_nbu_rates_sync(boolean) to authenticated;
revoke all on function private.request_nbu_rates() from public, anon, authenticated;
revoke all on function private.apply_nbu_rates() from public, anon, authenticated;
revoke all on function public.admin_request_nbu_rates() from public, anon;
grant execute on function public.admin_request_nbu_rates() to authenticated;
revoke all on function public.admin_apply_nbu_rates() from public, anon;
grant execute on function public.admin_apply_nbu_rates() to authenticated;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'lubeavto_request_nbu_rates') then
    perform cron.unschedule('lubeavto_request_nbu_rates');
  end if;
  if exists (select 1 from cron.job where jobname = 'lubeavto_apply_nbu_rates') then
    perform cron.unschedule('lubeavto_apply_nbu_rates');
  end if;
end $$;

select cron.schedule('lubeavto_request_nbu_rates', '5 7,14 * * *', $$select private.request_nbu_rates();$$);
select cron.schedule('lubeavto_apply_nbu_rates', '6 7,14 * * *', $$select private.apply_nbu_rates();$$);

-- =========================================================
-- Статистика відвідування сайту (приватна таблиця + RPC)
-- =========================================================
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
