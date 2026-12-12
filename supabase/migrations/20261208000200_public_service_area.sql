-- Permite a la app saber si un punto elegido en el buscador se puede reservar antes de cotizar.
create function public.in_service_area(p_lat double precision, p_lng double precision)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.in_service_area(p_lat, p_lng);
$$;

revoke execute on function public.in_service_area(double precision, double precision) from public, anon;
grant execute on function public.in_service_area(double precision, double precision) to authenticated;
