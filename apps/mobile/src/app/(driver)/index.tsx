import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, Switch, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatCOP, type Ride } from '@facilito/shared';

import { DarkMap } from '@/components/map/dark-map';
import { IncomingRideCard } from '@/components/ride/incoming-ride-card';
import { FloatingButton, PrimaryButton } from '@/components/ui/buttons';
import { Card, Divider } from '@/components/ui/card';
import { errorMessage } from '@/lib/format';
import { haversineKm } from '@/lib/geo';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { requestLocation, useCurrentLocation } from '@/lib/use-current-location';
import { useDriverLocationBroadcast } from '@/lib/use-driver-location';
import { useInterval } from '@/lib/use-interval';

const tabular = { fontVariant: ['tabular-nums' as const] };

export default function DriverDashboard() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { session, driver, refresh } = useSession();
  const { location, permissionDenied } = useCurrentLocation();
  const [toggling, setToggling] = useState(false);
  const [incoming, setIncoming] = useState<Ride | null>(null);
  const [accepting, setAccepting] = useState(false);
  const dismissed = useRef(new Set<string>());

  const online = Boolean(driver?.is_online);
  const balance = Number(driver?.credit_balance ?? 0);
  const noCredit = balance <= 0;
  const position = useDriverLocationBroadcast(online, permissionDenied ? null : location);

  // Retoma un viaje activo.
  useEffect(() => {
    if (!session) return;
    supabase
      .from('rides')
      .select('id')
      .eq('driver_id', session.user.id)
      .in('status', ['accepted', 'arriving', 'in_progress'])
      .maybeSingle()
      .then(({ data }) => {
        if (data) router.replace(`/(driver)/ride/${data.id}`);
      });
  }, [session]);

  const pollRequests = useCallback(async () => {
    if (!online || incoming) return;
    const { data } = await supabase
      .from('rides')
      .select('*')
      .eq('status', 'searching')
      .order('created_at', { ascending: true })
      .limit(10);
    const next = (data ?? []).find((r) => !dismissed.current.has(r.id));
    if (next) setIncoming(next);
  }, [online, incoming]);

  useInterval(() => void pollRequests(), 6_000, online);

  useEffect(() => {
    if (!online || !driver?.city_id) return;
    const channel = supabase
      .channel(`requests-${driver.city_id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'rides',
          filter: `city_id=eq.${driver.city_id}`,
        },
        () => void pollRequests(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [online, driver?.city_id, pollRequests]);

  const toggle = async (next: boolean) => {
    if (next && noCredit) {
      Alert.alert('Saldo insuficiente', 'Recarga créditos para conectarte y recibir viajes.', [
        { text: 'Ahora no', style: 'cancel' },
        { text: 'Recargar', onPress: () => router.push('/(driver)/topup') },
      ]);
      return;
    }
    setToggling(true);
    try {
      // Sin ubicación no hay a quién asignarle viajes cercanos.
      if (next && permissionDenied && !(await requestLocation())) return;
      if (next && position)
        await supabase.rpc('update_driver_location', {
          p_lat: position.latitude,
          p_lng: position.longitude,
        });
      const { error } = await supabase.rpc('set_driver_online', { p_online: next });
      if (error) throw error;
      await refresh();
    } catch (e) {
      Alert.alert('No se pudo cambiar tu estado', errorMessage(e));
    } finally {
      setToggling(false);
    }
  };

  const reject = useCallback(() => {
    setIncoming((current) => {
      if (current) dismissed.current.add(current.id);
      return null;
    });
  }, []);

  const accept = async () => {
    if (!incoming) return;
    setAccepting(true);
    const { error } = await supabase.rpc('accept_ride', { p_ride_id: incoming.id });
    setAccepting(false);
    if (error) {
      dismissed.current.add(incoming.id);
      setIncoming(null);
      Alert.alert('No se pudo aceptar', error.message);
      return;
    }
    router.replace(`/(driver)/ride/${incoming.id}`);
  };

  const pickupKm =
    incoming && position
      ? haversineKm(position, { latitude: incoming.origin_lat, longitude: incoming.origin_lng })
      : null;

  return (
    <View className="flex-1 bg-canvas">
      <View style={{ height: Math.round(height * 0.5) }}>
        <DarkMap
          center={position ?? { latitude: 5.5353, longitude: -73.3678 }}
          userLocation={position}
          pickup={
            incoming ? { latitude: incoming.origin_lat, longitude: incoming.origin_lng } : null
          }
          bottomInset={40}
        />
        <View className="absolute inset-x-4 flex-row justify-end" style={{ top: insets.top + 8 }}>
          <FloatingButton icon="menu" label="Menú" onPress={() => router.push('/account')} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: insets.bottom + 16 }}
      >
        {incoming ? (
          <IncomingRideCard
            key={incoming.id}
            ride={incoming}
            pickupKm={pickupKm}
            accepting={accepting}
            onAccept={accept}
            onReject={reject}
          />
        ) : null}

        <Card>
          <View className="flex-row items-center justify-between p-4">
            <View>
              <Text className="text-[20px] font-semibold text-white">
                {online ? 'Conectado' : 'Desconectado'}
              </Text>
              <Text className="text-[13px] text-secondary">
                {online ? 'Recibiendo solicitudes cercanas' : 'Conéctate para recibir viajes'}
              </Text>
            </View>
            <Switch
              value={online}
              disabled={toggling || (!online && noCredit)}
              onValueChange={(v) => void toggle(v)}
              trackColor={{ false: '#2E2E2E', true: '#D4B886' }}
              thumbColor="#FFFFFF"
              ios_backgroundColor="#2E2E2E"
            />
          </View>
          {noCredit ? (
            <View className="mx-4 mb-4 rounded-xl border border-danger/40 bg-black p-3">
              <Text className="text-[14px] font-medium text-danger">
                Sin créditos: recarga para poder conectarte.
              </Text>
            </View>
          ) : null}
          <Divider />
          <View className="items-center gap-1 p-5">
            <Text className="text-[13px] font-semibold uppercase tracking-wider text-secondary">
              Saldo de créditos
            </Text>
            <Text className="text-[40px] font-semibold text-champagne" style={tabular}>
              {formatCOP(balance)}
            </Text>
          </View>
          <View className="px-4 pb-4">
            <PrimaryButton
              title="Recargar créditos"
              variant={noCredit ? 'gold' : 'outline'}
              onPress={() => router.push('/(driver)/topup')}
            />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
