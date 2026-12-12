import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatCOP, PAYMENT_METHOD_LABELS, SUPPORT_EMERGENCY_NUMBER } from '@facilito/shared';

import { DarkMap } from '@/components/map/dark-map';
import { PaymentQr } from '@/components/ride/payment-qr';
import { FloatingButton, PrimaryButton, QuickAction } from '@/components/ui/buttons';
import { Card, Divider } from '@/components/ui/card';
import { clockIn, errorMessage, formatRating } from '@/lib/format';
import { haversineKm, minutesForKm, type LatLng } from '@/lib/geo';
import { getRoute } from '@/lib/maps-api';
import { supabase } from '@/lib/supabase';
import { tripDraft, useTripDraft } from '@/lib/trip-draft';
import { useInterval } from '@/lib/use-interval';
import { useRide } from '@/lib/use-ride';

const tabular = { fontVariant: ['tabular-nums' as const] };

interface RideDriver {
  full_name: string;
  phone: string | null;
  rating_avg: number;
  rating_count: number;
  motorcycle_brand: string | null;
  motorcycle_model: string | null;
  motorcycle_plate: string | null;
  motorcycle_color: string | null;
  nequi_phone: string | null;
  bre_b_key: string | null;
  lat: number | null;
  lng: number | null;
}

export default function PassengerRideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { ride } = useRide(id);
  const { reroute } = useTripDraft();
  const [driver, setDriver] = useState<RideDriver | null>(null);
  const [routeCoords, setRouteCoords] = useState<LatLng[]>([]);
  const [busy, setBusy] = useState(false);

  const status = ride?.status;
  const hasDriver = status === 'accepted' || status === 'arriving' || status === 'in_progress';
  const pickup = ride ? { latitude: ride.origin_lat, longitude: ride.origin_lng } : null;
  const dest = ride ? { latitude: ride.dest_lat, longitude: ride.dest_lng } : null;
  const moto =
    driver?.lat != null && driver?.lng != null
      ? { latitude: driver.lat, longitude: driver.lng }
      : null;
  const target = status === 'in_progress' ? dest : pickup;

  useInterval(
    () => {
      supabase.rpc('get_ride_driver', { p_ride_id: id }).then(({ data }) => {
        if (data?.[0]) setDriver(data[0] as RideDriver);
      });
    },
    4_000,
    hasDriver,
  );

  useEffect(() => {
    if (status === 'completed') router.replace(`/(passenger)/rate/${id}`);
    if (status === 'cancelled') {
      tripDraft.reset();
      Alert.alert('Viaje cancelado', ride?.cancellation_reason ?? 'El viaje fue cancelado.');
      router.replace('/(passenger)');
    }
  }, [status, id, ride?.cancellation_reason]);

  // Ruta: blanca mientras se busca; dorada desde la moto (o la recogida) hasta el objetivo.
  const routeFrom = hasDriver ? (status === 'in_progress' ? (moto ?? pickup) : moto) : pickup;
  const fromKey = routeFrom
    ? `${routeFrom.latitude.toFixed(3)},${routeFrom.longitude.toFixed(3)}`
    : '';
  useEffect(() => {
    const to = hasDriver ? target : dest;
    if (!routeFrom || !to) return;
    getRoute(routeFrom, to).then((r) => setRouteCoords(r.coordinates));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromKey, status, ride?.dest_lat]);

  // Cambio de destino elegido en la búsqueda.
  useEffect(() => {
    if (!reroute || !ride || !pickup) return;
    tripDraft.set('reroute', null);
    (async () => {
      setBusy(true);
      try {
        const r = await getRoute(pickup, reroute.coordinate);
        const { error } = await supabase.rpc('update_ride_destination', {
          p_ride_id: ride.id,
          p_dest_lat: reroute.coordinate.latitude,
          p_dest_lng: reroute.coordinate.longitude,
          p_dest_address: `${reroute.title} · ${reroute.address}`.slice(0, 200),
          p_distance_km: Math.round(r.distanceKm * 100) / 100,
          p_duration_min: r.durationMin,
        });
        if (error) throw error;
      } catch (e) {
        Alert.alert('No se pudo cambiar el destino', errorMessage(e));
      } finally {
        setBusy(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reroute]);

  if (!ride) {
    return (
      <View className="flex-1 items-center justify-center bg-transparent">
        <ActivityIndicator color="#FFFFFF" />
      </View>
    );
  }

  const etaMin = moto && target ? minutesForKm(haversineKm(moto, target) * 1.3) : null;
  const [destTitle, destAddress] = ride.dest_address.split(' · ');
  const payKey =
    ride.payment_method === 'nequi'
      ? driver?.nequi_phone
      : ride.payment_method === 'bre_b'
        ? driver?.bre_b_key
        : null;

  const title =
    status === 'searching'
      ? 'Buscando tu moto…'
      : status === 'accepted'
        ? `Tu moto llega en ${etaMin ?? '–'} min`
        : status === 'arriving'
          ? 'Tu conductor llegó'
          : `Llegando en ${etaMin ?? ride.duration_min} min a las ${clockIn(etaMin ?? Number(ride.duration_min))}`;

  const cancel = () =>
    Alert.alert('¿Cancelar el viaje?', undefined, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.rpc('cancel_ride', {
            p_ride_id: ride.id,
            p_reason: 'Cancelado por el pasajero',
          });
          if (error) Alert.alert('No se pudo cancelar', error.message);
        },
      },
    ]);

  const emergency = () =>
    Alert.alert('Emergencia', 'Elige una opción', [
      {
        text: `Llamar al ${SUPPORT_EMERGENCY_NUMBER}`,
        style: 'destructive',
        onPress: () => void Linking.openURL(`tel:${SUPPORT_EMERGENCY_NUMBER}`),
      },
      {
        text: 'Compartir mi viaje',
        onPress: () =>
          void Share.share({
            message: `Voy en Facilito con ${driver?.full_name ?? 'mi conductor'} (placa ${driver?.motorcycle_plate ?? ''}) hacia ${destTitle}. Ubicación: https://maps.google.com/?q=${moto?.latitude ?? ride.origin_lat},${moto?.longitude ?? ride.origin_lng}`,
          }),
      },
      { text: 'Cerrar', style: 'cancel' },
    ]);

  return (
    <View className="flex-1 bg-canvas">
      <View style={{ height: Math.round(height * 0.5) }}>
        <DarkMap
          center={pickup!}
          route={
            routeCoords.length > 1
              ? { coordinates: routeCoords, variant: hasDriver ? 'active' : 'preview' }
              : null
          }
          pickup={status === 'in_progress' ? null : pickup}
          destination={hasDriver && status !== 'in_progress' ? null : dest}
          moto={moto}
          bottomInset={40}
        />
        <View className="absolute inset-x-4 flex-row justify-end" style={{ top: insets.top + 8 }}>
          <FloatingButton icon="menu" label="Menú" onPress={() => router.push('/account')} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: insets.bottom + 16 }}
      >
        <Card>
          <View className="items-center px-4 py-4">
            <Text className="text-center text-[22px] font-semibold text-white" style={tabular}>
              {title}
            </Text>
            <Text className="mt-1 text-center text-[14px] text-secondary" numberOfLines={1}>
              {status === 'in_progress'
                ? destTitle
                : status === 'searching'
                  ? 'Avisaremos a las motos cercanas'
                  : ride.origin_address}
            </Text>
          </View>
          <Divider />
          {status === 'searching' ? (
            <View className="p-4">
              <ActivityIndicator color="#FFFFFF" />
            </View>
          ) : null}
          <Pressable
            disabled={busy}
            onPress={() => router.push('/(passenger)/search?target=reroute')}
            className="flex-row items-center justify-between px-4 py-3.5 active:opacity-60"
          >
            <View className="flex-1">
              <Text className="text-[13px] text-secondary">Destino</Text>
              <Text className="text-[15px] text-white" numberOfLines={1}>
                {destAddress ?? destTitle}
              </Text>
            </View>
            <Text className="text-[15px] font-semibold text-white">
              {busy ? 'Guardando…' : 'Editar destino'}
            </Text>
          </Pressable>
        </Card>

        {hasDriver && driver ? (
          <Card className="gap-4 p-4">
            <View className="flex-row items-center gap-3">
              <View className="h-12 w-12 items-center justify-center rounded-full border border-line bg-black">
                <Text className="text-lg font-semibold text-white">
                  {driver.full_name.charAt(0)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-[17px] font-semibold text-white">{driver.full_name}</Text>
                <Text className="text-[13px] text-secondary">
                  {driver.motorcycle_brand} {driver.motorcycle_model} · {driver.motorcycle_color}
                </Text>
                <Pressable
                  disabled={!ride?.driver_id}
                  onPress={() =>
                    router.push({
                      pathname: '/account/reviews',
                      params: { user: ride?.driver_id ?? '', role: 'driver' },
                    })
                  }
                  hitSlop={6}
                >
                  <Text className="text-[13px] text-secondary underline">
                    {formatRating(driver.rating_avg, driver.rating_count)} · Ver comentarios
                  </Text>
                </Pressable>
              </View>
              <View className="rounded-lg border border-pill-line px-2.5 py-1">
                <Text className="text-[15px] font-bold tracking-widest text-white">
                  {driver.motorcycle_plate}
                </Text>
              </View>
            </View>
            <View className="flex-row gap-2">
              <QuickAction
                icon="call-outline"
                label="Llamar"
                onPress={() => driver.phone && void Linking.openURL(`tel:${driver.phone}`)}
              />
              <QuickAction
                icon="logo-whatsapp"
                label="WhatsApp"
                onPress={() =>
                  driver.phone &&
                  void Linking.openURL(`https://wa.me/${driver.phone.replace('+', '')}`)
                }
              />
              <QuickAction
                icon="shield-checkmark-outline"
                label="Emergencia"
                tone="danger"
                onPress={emergency}
              />
            </View>
          </Card>
        ) : null}

        <Card className="gap-3 p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[15px] text-secondary">
              Tarifa · {PAYMENT_METHOD_LABELS[ride.payment_method]}
            </Text>
            <Text className="text-[20px] font-semibold text-white" style={tabular}>
              {formatCOP(Number(ride.estimated_fare))}
            </Text>
          </View>
          {payKey && status === 'in_progress' ? (
            <>
              <Divider />
              <PaymentQr label={PAYMENT_METHOD_LABELS[ride.payment_method]} value={payKey} />
            </>
          ) : null}
        </Card>

        {status !== 'in_progress' ? (
          <PrimaryButton title="Cancelar viaje" variant="danger" onPress={cancel} />
        ) : null}
      </ScrollView>
    </View>
  );
}
