-- Pruebas de los lugares guardados por usuario. Ejecutar con: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(17);

create function pg_temp.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
end $$;

\set ana '\'00000000-0000-0000-0000-0000000000f1\''
\set luis '\'00000000-0000-0000-0000-0000000000f2\''

insert into auth.users (instance_id, id, aud, role, email)
values ('00000000-0000-0000-0000-000000000000', :ana, 'authenticated', 'authenticated', 'ana@facilito.test'),
       ('00000000-0000-0000-0000-000000000000', :luis, 'authenticated', 'authenticated', 'luis@facilito.test');

-- 1. Frecuentes: un mismo punto suma usos en vez de duplicarse
select pg_temp.login(:ana);
select lives_ok($$ select public.record_place_use('Plaza de Bolívar', 'Tunja', 5.5353, -73.3678) $$, 'registra un lugar');
select lives_ok($$ select public.record_place_use('Plaza de Bolívar', 'Tunja centro', 5.53531, -73.36781) $$, 'repite el lugar');
select is((select count(*)::int from public.saved_places where kind = 'frequent'), 1, 'no duplica puntos cercanos');
select is((select uses from public.saved_places where kind = 'frequent'), 2, 'suma el uso');
select is((select lat from public.saved_places where kind = 'frequent'), 5.53531::float8, 'guarda el punto confirmado más reciente');
select lives_ok($$ select public.record_place_use('Terminal', 'Tunja', 5.5200, -73.3550) $$, 'otro lugar');
select is((select count(*)::int from public.saved_places where kind = 'frequent'), 2, 'lugar distinto se agrega');

-- 2. Casa: solo una por usuario
select lives_ok($$ select public.set_saved_place('home', 'Casa', 'Calle 20 # 10-15', 5.54, -73.36) $$, 'guarda casa');
select lives_ok($$ select public.set_saved_place('home', 'Casa', 'Carrera 9 # 18-30', 5.55, -73.35) $$, 'reemplaza casa');
select is((select address from public.saved_places where kind = 'home'), 'Carrera 9 # 18-30', 'queda una sola casa');
select throws_ok($$ select public.set_saved_place('frequent', 'X', '', 5.5, -73.3) $$, 'P0001',
  'Usa record_place_use para los lugares frecuentes', 'frecuente no va por set_saved_place');

-- Zona de servicio: Tunja sí, Bogotá no
select is(public.in_service_area(5.5353, -73.3678), true, 'Tunja está en la zona de servicio');
select is(public.in_service_area(4.6097, -74.0817), false, 'Bogotá está fuera de la zona de servicio');
select is(public.in_service_area(5.66, -73.22), true, 'la vía entre ciudades sirve como destino');
select is(public.in_service_area(5.66, -73.22, true), false, 'la vía entre ciudades no sirve como recogida');

-- 3. Privacidad: otro usuario no ve ni borra lugares ajenos
select pg_temp.login(:luis);
select is((select count(*)::int from public.saved_places), 0, 'no ve lugares de otro usuario');
delete from public.saved_places;
select pg_temp.login(:ana);
select is((select count(*)::int from public.saved_places), 3, 'otro usuario no puede borrarlos');

select * from finish();
rollback;
