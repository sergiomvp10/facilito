-- Permite a la app saber si un punto elegido en el buscador se puede reservar antes de cotizar.
-- La recogida debe estar dentro de una ciudad activa; el destino puede estar en las vías entre ellas.
create function public.in_service_area(
  p_lat double precision,
  p_lng double precision,
  p_pickup boolean default false
)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select case
    when p_pickup then private.city_for_point(p_lat, p_lng) is not null
    else private.in_service_area(p_lat, p_lng)
  end;
$$;

revoke execute on function public.in_service_area(double precision, double precision, boolean) from public, anon;
grant execute on function public.in_service_area(double precision, double precision, boolean) to authenticated;
