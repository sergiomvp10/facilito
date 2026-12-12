-- Pruebas de las notificaciones del viaje. Ejecutar con: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(21);

create function pg_temp.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
end $$;

create function pg_temp.kinds(p_ride uuid) returns text language sql as $$
  select coalesce(string_agg(kind::text, ',' order by created_at, kind), '')
  from public.ride_notifications where ride_id = p_ride;
$$;

\set pasajero '\'00000000-0000-0000-0000-0000000000b1\''
\set conductor '\'00000000-0000-0000-0000-0000000000c1\''
\set otro '\'00000000-0000-0000-0000-0000000000d2\''

insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values ('00000000-0000-0000-0000-000000000000', :otro,
        'authenticated', 'authenticated', 'otro2@facilito.test', '{"full_name":"Otro Pasajero"}');

-- Tokens de push
select pg_temp.login(:pasajero);
select lives_ok($$select register_push_token('ExponentPushToken[pasajero-123456]', 'ios')$$,
  'el pasajero registra su token de push');
select throws_ok($$select register_push_token('token-falso', 'ios')$$, '23514', null,
  'se rechaza un token que no es de Expo');

-- Viaje de prueba
update driver_profiles set location_updated_at = now() where user_id = :conductor;
select pg_temp.login(:conductor);
select set_driver_online(true);
select update_driver_location(5.5100, -73.3600);
select pg_temp.login(:pasajero);
insert into rides (passenger_id, city_id, estimated_fare, origin_lat, origin_lng, origin_address, origin_location,
                   dest_lat, dest_lng, dest_address, dest_location, distance_km, duration_min, payment_method)
values (auth.uid(), (select id from cities limit 1), 0, 5.5353, -73.3678, 'Plaza de Bolívar · Tunja', null,
        5.5530, -73.3550, 'UPTC · Avenida Central del Norte', null, 3.2, 10, 'nequi');
\set viaje '(select id from rides where passenger_id = \'00000000-0000-0000-0000-0000000000b1\')'

select pg_temp.login(:conductor);
select accept_ride(:viaje);
reset role;
select is(pg_temp.kinds(:viaje), 'driver_assigned', 'aceptar el viaje avisa que el conductor va en camino');
select alike((select body from ride_notifications where ride_id = :viaje and kind = 'driver_assigned'),
  '%TUN12A%', 'el aviso incluye la placa de la moto');
select ok(exists(select 1 from net.http_request_queue where url = 'https://exp.host/--/api/v2/push/send'
  and convert_from(body, 'utf8')::jsonb @> '[{"to": "ExponentPushToken[pasajero-123456]"}]'),
  'se envía la push al celular del pasajero');

-- Un minuto antes
select pg_temp.login(:conductor);
select update_driver_location(5.5200, -73.3650);
reset role;
select is(pg_temp.kinds(:viaje), 'driver_assigned', 'lejos de la recogida no se avisa todavía');
select pg_temp.login(:conductor);
select update_driver_location(5.5340, -73.3670);
select update_driver_location(5.5345, -73.3672);
reset role;
select is(pg_temp.kinds(:viaje), 'driver_assigned,driver_near', 'a menos de 400 m avisa una sola vez que llega en 1 minuto');

-- Llegada y espera
select pg_temp.login(:conductor);
select update_ride_status(:viaje, 'arriving');
reset role;
select is(pg_temp.kinds(:viaje), 'driver_assigned,driver_near,driver_arrived', 'avisa que el conductor llegó');
select private.notify_waiting_drivers();
select is((select count(*)::int from ride_notifications where ride_id = :viaje and kind = 'driver_waiting'), 0,
  'antes de 3 minutos no avisa la espera');
update rides set arriving_at = now() - interval '3 minutes 5 seconds' where id = :viaje;
select private.notify_waiting_drivers();
select private.notify_waiting_drivers();
select is((select count(*)::int from ride_notifications where ride_id = :viaje and kind = 'driver_waiting'), 1,
  'a los 3 minutos de espera avisa una sola vez');
select ok(exists(select 1 from cron.job where jobname = 'facilito-ride-waiting' and schedule = '30 seconds'),
  'la revisión de esperas corre cada 30 segundos');

-- Inicio y fin
select pg_temp.login(:conductor);
select update_ride_status(:viaje, 'in_progress');
select complete_ride(:viaje);
reset role;
select is((select count(*)::int from ride_notifications where ride_id = :viaje), 6,
  'avisa el inicio y el fin del viaje');
select is((select body from ride_notifications where ride_id = :viaje and kind = 'trip_started'),
  'Vas hacia UPTC. Buen viaje.', 'el aviso de inicio nombra el destino');

-- Privacidad
select pg_temp.login(:pasajero);
select is((select count(*)::int from ride_notifications), 6, 'el pasajero ve los avisos de su viaje');
select pg_temp.login(:otro);
select is((select count(*)::int from ride_notifications), 0, 'otro usuario no ve avisos ajenos');
select throws_ok($$insert into ride_notifications (ride_id, user_id, kind, title, body)
  values ((select id from rides limit 1), auth.uid(), 'driver_near', 'x', 'x')$$, '42501', null,
  'nadie puede crear avisos desde la app');
select is((select count(*)::int from push_tokens), 0, 'otro usuario no ve tokens ajenos');

-- El token pasa al último usuario que inicia sesión en ese celular
select register_push_token('ExponentPushToken[pasajero-123456]', 'ios');
select pg_temp.login(:pasajero);
select is((select count(*)::int from push_tokens), 0, 'el pasajero deja de recibir push en ese celular');
select pg_temp.login(:otro);
select unregister_push_token('ExponentPushToken[pasajero-123456]');
reset role;
select is((select count(*)::int from push_tokens), 0, 'al cerrar sesión se borra el token');

-- Cancelaciones
select pg_temp.login(:pasajero);
insert into rides (passenger_id, city_id, estimated_fare, origin_lat, origin_lng, origin_address, origin_location,
                   dest_lat, dest_lng, dest_address, dest_location, distance_km, duration_min, payment_method)
values (auth.uid(), (select id from cities limit 1), 0, 5.5353, -73.3678, 'Plaza de Bolívar', null,
        5.5530, -73.3550, 'UPTC', null, 3.2, 10, 'cash');
\set viaje2 '(select id from rides where passenger_id = \'00000000-0000-0000-0000-0000000000b1\' and status = \'searching\')'
select cancel_ride(:viaje2);
reset role;
select is((select count(*)::int from ride_notifications where kind = 'trip_cancelled'), 0,
  'si el pasajero cancela no se le avisa');

select pg_temp.login(:pasajero);
insert into rides (passenger_id, city_id, estimated_fare, origin_lat, origin_lng, origin_address, origin_location,
                   dest_lat, dest_lng, dest_address, dest_location, distance_km, duration_min, payment_method)
values (auth.uid(), (select id from cities limit 1), 0, 5.5353, -73.3678, 'Plaza de Bolívar', null,
        5.5530, -73.3550, 'UPTC', null, 3.2, 10, 'cash');
select pg_temp.login(:conductor);
select accept_ride((select id from rides where status = 'searching'));
select cancel_ride((select id from rides where driver_id = auth.uid() and status = 'accepted'), 'Se pinchó la llanta');
reset role;
select is((select body from ride_notifications where kind = 'trip_cancelled'), 'Se pinchó la llanta',
  'si el conductor cancela se avisa al pasajero con el motivo');

select * from finish();
rollback;
