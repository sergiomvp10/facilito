import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CITIES } from '@facilito/shared';

import { FloatingButton } from '@/components/ui/buttons';
import { Divider } from '@/components/ui/card';
import { formatKm } from '@/lib/format';
import { haversineKm, type LatLng } from '@/lib/geo';
import { newPlacesSession, resolvePlace, searchPlaces, type PlaceSuggestion } from '@/lib/maps-api';
import {
  clearRecentPlaces,
  deleteSavedPlace,
  listSavedPlaces,
  matchSavedPlaces,
  recordPlaceUse,
  RECENTS_LIMIT,
  setSavedPlace,
  toCoordinate,
  type PlaceInput,
  type SavedKind,
  type SavedPlace,
} from '@/lib/saved-places';
import {
  isInServiceArea,
  OUT_OF_AREA_MESSAGE,
  PICKUP_OUT_OF_AREA_MESSAGE,
} from '@/lib/service-area';
import { tripDraft, useTripDraft, type DraftTarget } from '@/lib/trip-draft';
import { useCurrentLocation } from '@/lib/use-current-location';

const DEBOUNCE_MS = 350;
const MIN_CHARS = 3;
const TUNJA: LatLng = { latitude: CITIES.tunja.center.lat, longitude: CITIES.tunja.center.lng };
const SLOT_LABELS: Record<SavedKind, { title: string; icon: keyof typeof Ionicons.glyphMap }> = {
  home: { title: 'Casa', icon: 'home-outline' },
  work: { title: 'Trabajo', icon: 'briefcase-outline' },
};
const KIND_ICON: Record<SavedPlace['kind'], keyof typeof Ionicons.glyphMap> = {
  home: 'home-outline',
  work: 'briefcase-outline',
  frequent: 'time-outline',
};

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { target = 'destination' } = useLocalSearchParams<{ target?: DraftTarget }>();
  const draft = useTripDraft();
  const { location, permissionDenied } = useCurrentLocation();
  const userLocation = permissionDenied ? null : location;
  const near = userLocation ?? draft.pickup?.coordinate ?? location;
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ query: string; results: PlaceSuggestion[] }>({
    query: '',
    results: [],
  });
  const [saved, setSaved] = useState<SavedPlace[]>([]);
  const [assigning, setAssigning] = useState<SavedKind | null>(null);
  const [choosing, setChoosing] = useState(false);
  const session = useRef(newPlacesSession());
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  const searchable = query.trim().length >= MIN_CHARS;
  const results = searchable ? found.results : [];
  const loading = searchable && found.query !== query;
  const savedMatches = searchable && !assigning ? matchSavedPlaces(saved, query) : [];
  const home = saved.find((p) => p.kind === 'home');
  const work = saved.find((p) => p.kind === 'work');
  const recents = saved.filter((p) => p.kind === 'frequent').slice(0, RECENTS_LIMIT);

  const reload = useCallback(() => {
    listSavedPlaces()
      .then(setSaved)
      .catch(() => undefined);
  }, []);
  useFocusEffect(reload);

  useEffect(() => {
    if (!searchable) return;
    const id = setTimeout(async () => {
      const list = await searchPlaces(query, near ?? TUNJA, session.current).catch(() => []);
      setFound({ query, results: list });
    }, DEBOUNCE_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, near?.latitude, near?.longitude]);

  const distanceTo = (point: LatLng) => (near ? haversineKm(near, point) : undefined);

  const finish = async (place: PlaceInput) => {
    session.current = newPlacesSession();
    if (assigning) {
      await setSavedPlace(assigning, place);
      setAssigning(null);
      setQuery('');
      reload();
      return;
    }
    if (!(await isInServiceArea(place.coordinate, target === 'pickup'))) {
      Alert.alert(
        'Fuera de la zona de servicio',
        target === 'pickup' ? PICKUP_OUT_OF_AREA_MESSAGE : OUT_OF_AREA_MESSAGE,
      );
      return;
    }
    tripDraft.set(target, place);
    void recordPlaceUse(place).catch(() => undefined);
    router.back();
  };

  const chooseSuggestion = async (s: PlaceSuggestion) => {
    if (choosing) return;
    setChoosing(true);
    try {
      const place = await resolvePlace(s, session.current);
      if (!place) return;
      await finish({ title: place.title, address: place.address, coordinate: place.coordinate });
    } finally {
      setChoosing(false);
    }
  };

  const chooseSaved = async (p: SavedPlace) => {
    if (choosing) return;
    setChoosing(true);
    try {
      await finish({ title: p.title, address: p.address, coordinate: toCoordinate(p) });
    } finally {
      setChoosing(false);
    }
  };

  const remove = (id: string) => {
    setSaved((list) => list.filter((p) => p.id !== id));
    void deleteSavedPlace(id).catch(reload);
  };

  const clearRecents = () => {
    setSaved((list) => list.filter((p) => p.kind !== 'frequent'));
    void clearRecentPlaces().catch(reload);
  };

  const startAssigning = (kind: SavedKind) => {
    setAssigning(kind);
    setQuery('');
    input.current?.focus();
  };

  const openPin = () => {
    const params = assigning ? `target=${target}&save=${assigning}` : `target=${target}`;
    if (assigning) {
      setAssigning(null);
      router.push(`/(passenger)/pin?${params}`);
    } else {
      router.replace(`/(passenger)/pin?${params}`);
    }
  };

  const title = assigning
    ? `Guardar ${SLOT_LABELS[assigning].title.toLowerCase()}`
    : target === 'pickup'
      ? 'Punto de recogida'
      : '¿A dónde vas?';

  return (
    <View className="flex-1 bg-transparent px-4" style={{ paddingTop: insets.top + 8 }}>
      <View className="flex-row items-center gap-3">
        <FloatingButton
          icon={assigning ? 'close' : 'chevron-back'}
          label={assigning ? 'Cancelar' : 'Atrás'}
          onPress={() => (assigning ? setAssigning(null) : router.back())}
        />
        <Text className="text-[17px] font-semibold text-white">{title}</Text>
      </View>
      <View className="mt-4 h-14 flex-row items-center gap-2 rounded-2xl border border-line bg-surface px-4">
        <Ionicons name="search" size={18} color="#8E8E93" />
        <TextInput
          ref={input}
          autoFocus
          value={query}
          onChangeText={setQuery}
          placeholder={assigning ? 'Busca la dirección' : 'Dirección, lugar o negocio'}
          placeholderTextColor="#525252"
          keyboardAppearance="dark"
          selectionColor="#D4B886"
          autoCorrect={false}
          className="flex-1 text-[17px] text-white"
          returnKeyType="search"
        />
        {loading || choosing ? <ActivityIndicator color="#8E8E93" /> : null}
        {query && !loading && !choosing ? (
          <Pressable accessibilityLabel="Borrar texto" hitSlop={10} onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color="#525252" />
          </Pressable>
        ) : null}
      </View>

      <ScrollView className="mt-3" keyboardShouldPersistTaps="handled">
        {searchable ? (
          <>
            {savedMatches.map((p) => (
              <PlaceRow
                key={p.id}
                icon={KIND_ICON[p.kind]}
                title={p.kind === 'frequent' ? p.title : SLOT_LABELS[p.kind].title}
                subtitle={p.address}
                distanceKm={distanceTo(toCoordinate(p))}
                onPress={() => void chooseSaved(p)}
              />
            ))}
            {results.map((s) => (
              <PlaceRow
                key={s.id}
                icon="location-outline"
                title={s.title}
                subtitle={s.subtitle}
                distanceKm={s.distanceKm ?? (s.coordinate ? distanceTo(s.coordinate) : undefined)}
                onPress={() => void chooseSuggestion(s)}
              />
            ))}
            {!loading && results.length === 0 && savedMatches.length === 0 ? (
              <Text className="py-4 text-[15px] text-secondary">
                No encontramos esa dirección. Fíjala en el mapa.
              </Text>
            ) : null}
          </>
        ) : assigning ? null : (
          <>
            {(['home', 'work'] as const).map((kind) => {
              const place = kind === 'home' ? home : work;
              return place ? (
                <PlaceRow
                  key={kind}
                  icon={SLOT_LABELS[kind].icon}
                  title={SLOT_LABELS[kind].title}
                  subtitle={place.address}
                  distanceKm={distanceTo(toCoordinate(place))}
                  onPress={() => void chooseSaved(place)}
                  onRemove={() => remove(place.id)}
                />
              ) : (
                <PlaceRow
                  key={kind}
                  icon={SLOT_LABELS[kind].icon}
                  title={`Agregar ${SLOT_LABELS[kind].title.toLowerCase()}`}
                  subtitle="Guárdala para pedir más rápido"
                  onPress={() => startAssigning(kind)}
                />
              );
            })}
            {recents.length > 0 ? (
              <View className="mt-5 flex-row items-center justify-between pb-1">
                <Text className="text-[13px] font-semibold uppercase tracking-wider text-secondary">
                  Recientes
                </Text>
                <Pressable accessibilityRole="button" hitSlop={10} onPress={clearRecents}>
                  <Text className="text-[13px] font-semibold text-champagne">Borrar recientes</Text>
                </Pressable>
              </View>
            ) : null}
            {recents.map((p) => (
              <PlaceRow
                key={p.id}
                icon="time-outline"
                title={p.title}
                subtitle={p.address}
                distanceKm={distanceTo(toCoordinate(p))}
                onPress={() => void chooseSaved(p)}
                onRemove={() => remove(p.id)}
              />
            ))}
          </>
        )}
        <Divider />
        <PlaceRow
          icon="pin-outline"
          title="Fijar ubicación en el mapa"
          subtitle="Para zonas rurales o puntos sin dirección exacta"
          onPress={openPin}
        />
        <View style={{ height: insets.bottom + 24 }} />
      </ScrollView>
    </View>
  );
}

function PlaceRow({
  icon,
  title,
  subtitle,
  distanceKm,
  onPress,
  onRemove,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  distanceKm?: number;
  onPress: () => void;
  onRemove?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 border-b border-line py-4 active:opacity-60"
    >
      <View className="w-10 items-center">
        <Ionicons name={icon} size={20} color="#8E8E93" />
        {distanceKm != null ? (
          <Text className="mt-1 text-[11px] text-secondary" numberOfLines={1}>
            {formatKm(distanceKm)}
          </Text>
        ) : null}
      </View>
      <View className="flex-1">
        <Text className="text-[16px] font-medium text-white" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-[13px] text-secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onRemove ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Borrar ${title}`}
          hitSlop={12}
          onPress={onRemove}
          className="h-8 w-8 items-center justify-center rounded-full active:bg-floating"
        >
          <Ionicons name="close" size={18} color="#8E8E93" />
        </Pressable>
      ) : null}
    </Pressable>
  );
}
