-- Facilito · Lugares de cada usuario: Casa, Trabajo y frecuentes/recientes (solo los ve su dueño)

create type public.saved_place_kind as enum ('home', 'work', 'frequent');

create table public.saved_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind public.saved_place_kind not null default 'frequent',
  title text not null check (char_length(title) between 1 and 120),
  address text not null default '' check (char_length(address) <= 200),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  uses integer not null default 1 check (uses >= 1),
  last_used_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

comment on table public.saved_places is 'Casa, Trabajo y lugares frecuentes que cada usuario confirmó. Privados por usuario.';

create unique index saved_places_one_home_work on public.saved_places (user_id, kind)
  where kind in ('home', 'work');
create index saved_places_user_recent_idx on public.saved_places (user_id, last_used_at desc);

alter table public.saved_places enable row level security;

create policy saved_places_select_own on public.saved_places
for select to authenticated using (user_id = (select auth.uid()));

create policy saved_places_insert_own on public.saved_places
for insert to authenticated with check (user_id = (select auth.uid()));

create policy saved_places_update_own on public.saved_places
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy saved_places_delete_own on public.saved_places
for delete to authenticated using (user_id = (select auth.uid()));

-- Registra el uso de un lugar: si ya existe uno frecuente a menos de 40 m, suma un uso.
-- Conserva como máximo 50 frecuentes por usuario.
create function public.record_place_use(
  p_title text,
  p_address text,
  p_lat double precision,
  p_lng double precision
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Debes iniciar sesión';
  end if;

  select sp.id into v_id
  from public.saved_places sp
  where sp.user_id = v_user
    and sp.kind = 'frequent'
    and extensions.st_dwithin(
      extensions.st_setsrid(extensions.st_makepoint(sp.lng, sp.lat), 4326)::extensions.geography,
      extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
      40
    )
  order by sp.last_used_at desc
  limit 1;

  if v_id is null then
    insert into public.saved_places (user_id, kind, title, address, lat, lng)
    values (v_user, 'frequent', left(p_title, 120), left(coalesce(p_address, ''), 200), p_lat, p_lng)
    returning id into v_id;
  else
    update public.saved_places
    set uses = uses + 1,
        last_used_at = now(),
        title = left(p_title, 120),
        address = left(coalesce(p_address, ''), 200),
        lat = p_lat,
        lng = p_lng
    where id = v_id;
  end if;

  delete from public.saved_places
  where id in (
    select sp.id
    from public.saved_places sp
    where sp.user_id = v_user and sp.kind = 'frequent'
    order by sp.last_used_at desc
    offset 50
  );

  return v_id;
end;
$$;

-- Guarda o reemplaza Casa o Trabajo.
create function public.set_saved_place(
  p_kind public.saved_place_kind,
  p_title text,
  p_address text,
  p_lat double precision,
  p_lng double precision
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Debes iniciar sesión';
  end if;
  if p_kind = 'frequent' then
    raise exception 'Usa record_place_use para los lugares frecuentes';
  end if;

  delete from public.saved_places where user_id = v_user and kind = p_kind;
  insert into public.saved_places (user_id, kind, title, address, lat, lng)
  values (v_user, p_kind, left(p_title, 120), left(coalesce(p_address, ''), 200), p_lat, p_lng)
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.record_place_use(text, text, double precision, double precision) from public, anon;
revoke execute on function public.set_saved_place(public.saved_place_kind, text, text, double precision, double precision) from public, anon;
grant execute on function public.record_place_use(text, text, double precision, double precision) to authenticated;
grant execute on function public.set_saved_place(public.saved_place_kind, text, text, double precision, double precision) to authenticated;
