-- Facilito · Notificaciones del viaje para el pasajero.
-- Cada aviso se registra una sola vez por viaje (ride_id, kind). La app lo recibe por Realtime cuando
-- está abierta y por push (Expo) cuando está cerrada. Los avisos los genera el servidor, no el celular.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create type public.ride_notification_kind as enum (
  'driver_assigned',
  'driver_near',
  'driver_arrived',
  'driver_waiting',
  'trip_started',
  'trip_completed',
  'trip_cancelled'
);

create table public.ride_notifications (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.rides (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.ride_notification_kind not null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  unique (ride_id, kind)
);

comment on table public.ride_notifications is 'Avisos del viaje para el pasajero. Solo los crea el servidor; cada tipo se envía una vez por viaje.';

create index ride_notifications_user_idx on public.ride_notifications (user_id, created_at desc);

alter table public.ride_notifications enable row level security;

create policy ride_notifications_select_own on public.ride_notifications
  for select to authenticated using (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.ride_notifications;

-- Tokens de push de Expo. Un token pertenece al último usuario que inició sesión en ese celular.
create table public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,200}\]$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);

create index push_tokens_user_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

create policy push_tokens_select_own on public.push_tokens
  for select to authenticated using (user_id = (select auth.uid()));

create function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Debes iniciar sesión' using errcode = '42501';
  end if;
  insert into public.push_tokens (token, user_id, platform)
  values (p_token, (select auth.uid()), p_platform)
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end;
$$;

create function public.unregister_push_token(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens where token = p_token and user_id = (select auth.uid());
$$;

revoke execute on function public.register_push_token(text, text) from public, anon;
revoke execute on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;

-- Envía la push a todos los celulares del usuario. pg_net hace la petición después del commit,
-- así que una falla de Expo no revierte el cambio de estado del viaje.
create function private.send_push(
  p_user uuid,
  p_title text,
  p_body text,
  p_data jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_messages jsonb;
begin
  select jsonb_agg(jsonb_build_object(
           'to', t.token,
           'title', p_title,
           'body', p_body,
           'data', p_data,
           'sound', 'default',
           'priority', 'high',
           'channelId', 'ride'
         ))
  into v_messages
  from public.push_tokens t
  where t.user_id = p_user;

  if v_messages is null then
    return;
  end if;

  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := v_messages,
    headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
  );
end;
$$;

create function private.notify_ride(
  p_ride public.rides,
  p_kind public.ride_notification_kind,
  p_title text,
  p_body text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.ride_notifications (ride_id, user_id, kind, title, body)
  values (p_ride.id, p_ride.passenger_id, p_kind, p_title, p_body)
  on conflict (ride_id, kind) do nothing
  returning id into v_id;

  if v_id is null then
    return;
  end if;

  perform private.send_push(
    p_ride.passenger_id,
    p_title,
    p_body,
    jsonb_build_object('ride_id', p_ride.id, 'kind', p_kind)
  );
end;
$$;

create function private.place_name(p_address text)
returns text
language sql
immutable
set search_path = ''
as $$
  select split_part(p_address, ' · ', 1);
$$;

create function private.rides_notify_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plate text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  select d.motorcycle_plate into v_plate from public.driver_profiles d where d.user_id = new.driver_id;

  case new.status
    when 'accepted' then
      perform private.notify_ride(new, 'driver_assigned', 'Tu conductor va en camino',
        coalesce('Moto de placa ' || v_plate || '. ', '') || 'Te avisamos cuando esté cerca.');
    when 'arriving' then
      perform private.notify_ride(new, 'driver_arrived', 'Tu conductor llegó',
        'Te espera en ' || private.place_name(new.origin_address) || coalesce(' · placa ' || v_plate, '') || '.');
    when 'in_progress' then
      perform private.notify_ride(new, 'trip_started', 'Tu viaje comenzó',
        'Vas hacia ' || private.place_name(new.dest_address) || '. Buen viaje.');
    when 'completed' then
      perform private.notify_ride(new, 'trip_completed', 'Llegaste a tu destino',
        'Gracias por viajar con Facilito. Califica tu viaje.');
    when 'cancelled' then
      if new.cancelled_by is distinct from new.passenger_id then
        perform private.notify_ride(new, 'trip_cancelled', 'Tu viaje fue cancelado',
          coalesce(nullif(new.cancellation_reason, ''), 'El conductor canceló el viaje.'));
      end if;
    else
      null;
  end case;
  return new;
end;
$$;

create trigger rides_notify_status
  after update of status on public.rides
  for each row execute function private.rides_notify_status();

-- A unos 400 m una moto en ciudad está a cerca de un minuto del punto de recogida.
create or replace function public.update_driver_location(p_lat double precision, p_lng double precision)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_point extensions.geography;
  v_ride public.rides;
begin
  if p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Coordenadas inválidas' using errcode = '22023';
  end if;
  v_point := private.make_point(p_lat, p_lng);
  update public.driver_profiles
  set current_location = v_point
  where user_id = (select auth.uid());
  if not found then
    raise exception 'No tienes perfil de conductor' using errcode = 'P0002';
  end if;

  for v_ride in
    select r.* from public.rides r
    where r.driver_id = (select auth.uid())
      and r.status = 'accepted'
      and extensions.st_dwithin(r.origin_location, v_point, 400)
  loop
    perform private.notify_ride(v_ride, 'driver_near', 'Tu moto llega en 1 minuto',
      'Ve saliendo a ' || private.place_name(v_ride.origin_address) || '.');
  end loop;
end;
$$;

-- Avisa cuando el conductor lleva 3 minutos esperando desde que marcó que llegó.
create function private.notify_waiting_drivers()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ride public.rides;
begin
  for v_ride in
    select r.* from public.rides r
    where r.status = 'arriving'
      and r.arriving_at <= now() - interval '3 minutes'
      and r.arriving_at > now() - interval '1 hour'
      and not exists (
        select 1 from public.ride_notifications n where n.ride_id = r.id and n.kind = 'driver_waiting'
      )
  loop
    perform private.notify_ride(v_ride, 'driver_waiting', 'Tu conductor lleva 3 minutos esperando',
      'Sal a ' || private.place_name(v_ride.origin_address) || ' para no perder tu viaje.');
  end loop;
end;
$$;

create index rides_arriving_idx on public.rides (arriving_at) where status = 'arriving';

select cron.schedule('facilito-ride-waiting', '30 seconds', 'select private.notify_waiting_drivers()');
