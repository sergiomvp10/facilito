-- Calificaciones de ambos lados del viaje. Ejecutar con: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(18);

create function pg_temp.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
end $$;

\set pasajero '\'00000000-0000-0000-0000-0000000000b1\''
\set conductor '\'00000000-0000-0000-0000-0000000000c1\''

-- Viaje de prueba hasta completarlo
update driver_profiles set location_updated_at = now() where user_id = :conductor;
select pg_temp.login(:conductor);
select set_driver_online(true);
select pg_temp.login(:pasajero);
insert into rides (passenger_id, city_id, estimated_fare, origin_lat, origin_lng, origin_address, origin_location,
                   dest_lat, dest_lng, dest_address, dest_location, distance_km, duration_min, payment_method,
                   passenger_rating, passenger_comment, rated_at, driver_rating, driver_comment, driver_rated_at)
values (auth.uid(), (select id from cities limit 1), 0, 5.5353, -73.3678, 'Plaza de Bolívar', null,
        5.5530, -73.3550, 'UPTC', null, 3.2, 10, 'cash', 1, 'Falso', now(), 5, 'Falso', now());
select set_config('role', 'postgres', true);
select is((select count(*)::int from rides where passenger_rating is not null or passenger_comment is not null
             or rated_at is not null or driver_rating is not null or driver_comment is not null
             or driver_rated_at is not null), 0,
  'el pasajero no puede crear un viaje con calificaciones precargadas');
delete from rides where dest_address = 'UPTC';
select pg_temp.login(:pasajero);
insert into rides (passenger_id, city_id, estimated_fare, origin_lat, origin_lng, origin_address, origin_location,
                   dest_lat, dest_lng, dest_address, dest_location, distance_km, duration_min, payment_method)
values (auth.uid(), (select id from cities limit 1), 0, 5.5353, -73.3678, 'Plaza de Bolívar', null,
        5.5530, -73.3550, 'UPTC · Avenida Central del Norte', null, 3.2, 10, 'cash');
select pg_temp.login(:conductor);
select accept_ride((select id from rides where status = 'searching'));

select throws_ok($$select rate_passenger((select id from rides where driver_id = auth.uid()), 5::smallint)$$,
  'P0001', null, 'el conductor no califica un viaje sin terminar');

select update_ride_status((select id from rides where driver_id = auth.uid()), 'arriving');
select update_ride_status((select id from rides where driver_id = auth.uid()), 'in_progress');
select complete_ride((select id from rides where driver_id = auth.uid()));

-- Conductor → pasajero
select pg_temp.login(:pasajero);
select throws_ok($$select rate_passenger((select id from rides where passenger_id = auth.uid()), 5::smallint)$$,
  'P0001', null, 'el pasajero no puede usar la calificación del conductor');
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$select rate_passenger((select id from rides limit 1), 5::smallint)$$,
  'P0001', null, 'un usuario ajeno al viaje no lo califica');

select pg_temp.login(:conductor);
select throws_ok($$select rate_passenger((select id from rides where driver_id = auth.uid()), 0::smallint)$$,
  '22023', null, 'no se acepta 0 estrellas');
select throws_ok($$select rate_passenger((select id from rides where driver_id = auth.uid()), 6::smallint)$$,
  '22023', null, 'no se aceptan 6 estrellas');
select lives_ok($$select rate_passenger((select id from rides where driver_id = auth.uid()), 3::smallint,
  '  Puntual y amable  ')$$, 'el conductor califica al pasajero');
select throws_ok($$select rate_passenger((select id from rides where driver_id = auth.uid()), 5::smallint)$$,
  'P0001', null, 'el conductor califica una sola vez');
select set_config('role', 'postgres', true);
select is((select (passenger_rating_avg, passenger_rating_count)::text from profiles where id = :pasajero),
  '(3.00,1)', 'la calificación queda en el perfil del pasajero');
select is((select rating_count from profiles where id = :pasajero), 0,
  'no cambia la calificación del pasajero como conductor');
select pg_temp.login(:conductor);
select is((select rating_count from get_ride_passenger((select id from rides where driver_id = auth.uid()))), 1,
  'el conductor ve la cantidad de calificaciones del pasajero');

-- Pasajero → conductor
select pg_temp.login(:pasajero);
select lives_ok($$select rate_ride((select id from rides where passenger_id = auth.uid()), 4::smallint,
  'Excelente servicio')$$, 'el pasajero califica al conductor');
select is((select (rating_avg, rating_count)::text from get_user_rating(:conductor, 'driver')),
  '(4.00,1)', 'la calificación queda en el perfil del conductor');

-- Comentarios públicos
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select is((select comment || ' — ' || author_name from get_user_reviews(:conductor, 'driver')),
  'Excelente servicio — Laura', 'cualquier usuario ve el comentario público del conductor con el primer nombre');
select is((select comment from get_user_reviews(:pasajero, 'passenger')), 'Puntual y amable',
  'el comentario al pasajero es público y sin espacios sobrantes');
select is((select count(*)::int from get_user_reviews(:pasajero, 'driver')), 0,
  'los comentarios como conductor y como pasajero no se mezclan');
select throws_ok($$select * from get_user_reviews('00000000-0000-0000-0000-0000000000b1', 'admin')$$,
  '22023', null, 'rol no válido');

-- Nadie cambia su calificación directamente
select pg_temp.login(:pasajero);
select throws_ok($$update profiles set passenger_rating_avg = 5 where id = auth.uid()$$,
  '42501', null, 'el pasajero no puede cambiar su calificación');

select * from finish();
rollback;
