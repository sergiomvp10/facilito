import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CITIES } from '@facilito/shared';

import { DarkMap } from '@/components/map/dark-map';
import { FloatingButton, PrimaryButton } from '@/components/ui/buttons';
import type { LatLng } from '@/lib/geo';
import { reverseGeocode } from '@/lib/maps-api';
import { recordPlaceUse, setSavedPlace, type SavedKind } from '@/lib/saved-places';
import {
  isInServiceArea,
  OUT_OF_AREA_MESSAGE,
  PICKUP_OUT_OF_AREA_MESSAGE,
} from '@/lib/service-area';
import { tripDraft, useTripDraft, type DraftTarget } from '@/lib/trip-draft';
import { useCurrentLocation } from '@/lib/use-current-location';

const TUNJA: LatLng = { latitude: CITIES.tunja.center.lat, longitude: CITIES.tunja.center.lng };

/** Fijar un punto moviendo el mapa bajo un pin central (direcciones rurales o sin nomenclatura). */
export default function PinScreen() {
  const insets = useSafeAreaInsets();
  const { target = 'destination', save } = useLocalSearchParams<{
    target?: DraftTarget;
    save?: SavedKind;
  }>();
  const draft = useTripDraft();
  const { location, permissionDenied } = useCurrentLocation();
  const userLocation = permissionDenied ? null : location;
  const [start] = useState<LatLng>(
    () => draft[target]?.coordinate ?? draft.pickup?.coordinate ?? TUNJA,
  );
  const [point, setPoint] = useState<LatLng>(start);
  const [resolved, setResolved] = useState<{ key: string; address: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const key = `${point.latitude.toFixed(5)},${point.longitude.toFixed(5)}`;
  const address = resolved?.key === key ? resolved.address : null;

  useEffect(() => {
    let cancelled = false;
    const id = setTimeout(() => {
      reverseGeocode(point).then((a) => {
        if (!cancelled) setResolved({ key, address: a });
      });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const confirm = async () => {
    if (!address) return;
    const place = { title: address, address, coordinate: point };
    setSaving(true);
    try {
      if (save) {
        await setSavedPlace(save, place);
      } else {
        if (!(await isInServiceArea(point, target === 'pickup'))) {
          Alert.alert(
            'Fuera de la zona de servicio',
            target === 'pickup' ? PICKUP_OUT_OF_AREA_MESSAGE : OUT_OF_AREA_MESSAGE,
          );
          return;
        }
        tripDraft.set(target, place);
        void recordPlaceUse(place).catch(() => undefined);
      }
      router.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="flex-1 bg-black">
      <View className="flex-1">
        <DarkMap
          center={start}
          userLocation={userLocation}
          bottomInset={24}
          onCenterChange={setPoint}
        />
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
          style={{ paddingBottom: 36 }}
        >
          <Ionicons name="location" size={44} color="#D4B886" />
        </View>
        <View
          className="absolute left-4 right-4 flex-row items-center gap-3"
          style={{ top: insets.top + 8 }}
        >
          <FloatingButton icon="chevron-back" label="Atrás" onPress={() => router.back()} />
          <View className="rounded-full bg-floating px-4 py-2">
            <Text className="text-[15px] font-semibold text-white">
              Mueve el mapa hasta el punto
            </Text>
          </View>
        </View>
      </View>
      <View className="gap-4 bg-black px-5 pt-5" style={{ paddingBottom: insets.bottom + 16 }}>
        <View className="flex-row items-center gap-3">
          <Ionicons name="pin-outline" size={20} color="#8E8E93" />
          <Text className="flex-1 text-[16px] font-medium text-white" numberOfLines={2}>
            {address ?? 'Buscando dirección…'}
          </Text>
        </View>
        <PrimaryButton
          title={save ? 'Guardar este punto' : 'Confirmar ubicación'}
          disabled={!address}
          loading={saving}
          onPress={() => void confirm()}
        />
      </View>
    </View>
  );
}
