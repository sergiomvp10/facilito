-- Calificaciones de ambos lados del viaje y comentarios públicos.
-- profiles.rating_avg/rating_count = calificación recibida como conductor (rate_ride).
-- profiles.passenger_rating_avg/passenger_rating_count = calificación recibida como pasajero.

alter table public.profiles
  add column passenger_rating_avg numeric(3, 2) not null default 5.00
    check (passenger_rating_avg between 0 and 5),
  add column passenger_rating_count integer not null default 0 check (passenger_rating_count >= 0);

-- Calificación del conductor al pasajero.
alter table public.rides
  add column driver_rating smallint check (driver_rating between 1 and 5),
  add column driver_comment text check (char_length(driver_comment) <= 300),
  add column driver_rated_at timestamptz;

-- Las calificaciones solo entran por rate_ride y rate_passenger, nunca al crear el viaje.
create function private.rides_clear_ratings_on_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not private.is_privileged() then
    new.passenger_rating := null;
    new.passenger_comment := null;
    new.rated_at := null;
    new.driver_rating := null;
    new.driver_comment := null;
    new.driver_rated_at := null;
  end if;
  return new;
end;
$$;

create trigger rides_clear_ratings_on_insert
  before insert on public.rides
  for each row execute function private.rides_clear_ratings_on_insert();

-- Solo las funciones del servidor cambian la calificación como pasajero.
create function private.profiles_passenger_rating_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not private.is_privileged()
     and (new.passenger_rating_avg, new.passenger_rating_count)
         is distinct from (old.passenger_rating_avg, old.passenger_rating_count) then
    raise exception 'No tienes permiso para cambiar la calificación' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_passenger_rating_guard
  before update on public.profiles
  for each row execute function private.profiles_passenger_rating_guard();

-- El conductor califica al pasajero (una sola vez por viaje completado).
create function public.rate_passenger(p_ride_id uuid, p_rating smallint, p_comment text default null)
returns public.rides
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ride public.rides;
begin
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'La calificación debe estar entre 1 y 5' using errcode = '22023';
  end if;

  update public.rides
  set driver_rating = p_rating,
      driver_comment = nullif(left(trim(p_comment), 300), ''),
      driver_rated_at = now()
  where id = p_ride_id
    and driver_id = (select auth.uid())
    and status = 'completed'
    and driver_rating is null
  returning * into v_ride;
  if not found then
    raise exception 'Este viaje no se puede calificar' using errcode = 'P0001';
  end if;

  update public.profiles p
  set passenger_rating_avg = round(
        (p.passenger_rating_avg * p.passenger_rating_count + p_rating) / (p.passenger_rating_count + 1), 2),
      passenger_rating_count = p.passenger_rating_count + 1
  where p.id = v_ride.passenger_id;

  return v_ride;
end;
$$;

-- El conductor ve la calificación del pasajero como pasajero, no como conductor.
drop function public.get_ride_passenger(uuid);
create function public.get_ride_passenger(p_ride_id uuid)
returns table (
  passenger_id uuid,
  full_name text,
  phone text,
  avatar_url text,
  rating_avg numeric,
  rating_count integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return query
    select p.id, p.full_name, p.phone, p.avatar_url, p.passenger_rating_avg, p.passenger_rating_count
    from public.rides r
    join public.profiles p on p.id = r.passenger_id
    where r.id = p_ride_id
      and (r.driver_id = (select auth.uid()) or private.is_admin())
      and r.status in ('accepted', 'arriving', 'in_progress', 'completed');
end;
$$;

-- Promedio público de un usuario como conductor ('driver') o como pasajero ('passenger').
create function public.get_user_rating(p_user_id uuid, p_role text)
returns table (full_name text, rating_avg numeric, rating_count integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_role not in ('driver', 'passenger') then
    raise exception 'Rol no válido' using errcode = '22023';
  end if;
  return query
    select initcap(split_part(trim(p.full_name), ' ', 1)),
           case when p_role = 'driver' then p.rating_avg else p.passenger_rating_avg end,
           case when p_role = 'driver' then p.rating_count else p.passenger_rating_count end
    from public.profiles p
    where p.id = p_user_id;
end;
$$;

-- Comentarios públicos recibidos. Del autor solo se expone el primer nombre.
create function public.get_user_reviews(p_user_id uuid, p_role text, p_limit integer default 30)
returns table (rating smallint, comment text, author_name text, rated_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_role not in ('driver', 'passenger') then
    raise exception 'Rol no válido' using errcode = '22023';
  end if;
  return query
    select r.passenger_rating, r.passenger_comment,
           initcap(split_part(trim(a.full_name), ' ', 1)), r.rated_at
    from public.rides r
    join public.profiles a on a.id = r.passenger_id
    where p_role = 'driver' and r.driver_id = p_user_id
      and r.passenger_rating is not null and r.passenger_comment is not null
    union all
    select r.driver_rating, r.driver_comment,
           initcap(split_part(trim(a.full_name), ' ', 1)), r.driver_rated_at
    from public.rides r
    join public.profiles a on a.id = r.driver_id
    where p_role = 'passenger' and r.passenger_id = p_user_id
      and r.driver_rating is not null and r.driver_comment is not null
    order by 4 desc
    limit least(greatest(coalesce(p_limit, 30), 1), 100);
end;
$$;

revoke execute on function private.profiles_passenger_rating_guard() from public, anon, authenticated;
revoke execute on function public.rate_passenger(uuid, smallint, text) from public, anon;
revoke execute on function public.get_ride_passenger(uuid) from public, anon;
revoke execute on function public.get_user_rating(uuid, text) from public, anon;
revoke execute on function public.get_user_reviews(uuid, text, integer) from public, anon;

grant execute on function public.rate_passenger(uuid, smallint, text) to authenticated;
grant execute on function public.get_ride_passenger(uuid) to authenticated;
grant execute on function public.get_user_rating(uuid, text) to authenticated;
grant execute on function public.get_user_reviews(uuid, text, integer) to authenticated;
