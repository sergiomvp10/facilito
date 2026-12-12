import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { normalizeAddressQuery } from '@facilito/shared';

import { decodePolyline, haversineKm, minutesForKm, type LatLng } from './geo';

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
const IOS_BUNDLE_ID = 'co.facilito.app';

export const hasGoogleMaps = Boolean(GOOGLE_KEY);

export interface RouteResult {
  coordinates: LatLng[];
  distanceKm: number;
  durationMin: number;
}

export interface PlaceSuggestion {
  id: string;
  title: string;
  subtitle: string;
  /** Ya resuelto cuando viene del geocodificador local o de un lugar guardado. */
  coordinate?: LatLng;
  /** Distancia aproximada desde la ubicación del usuario. */
  distanceKm?: number;
}

export interface ResolvedPlace {
  title: string;
  address: string;
  coordinate: LatLng;
}

function googleHeaders(fieldMask?: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'X-Goog-Api-Key': GOOGLE_KEY ?? '',
    ...(Platform.OS === 'ios' ? { 'X-Ios-Bundle-Identifier': IOS_BUNDLE_ID } : {}),
    ...(fieldMask ? { 'X-Goog-FieldMask': fieldMask } : {}),
  };
}

function straightRoute(origin: LatLng, destination: LatLng): RouteResult {
  // Sin Google: aproximación de ruta urbana (línea recta × 1.35).
  const distanceKm = Math.max(0.2, haversineKm(origin, destination) * 1.35);
  return { coordinates: [origin, destination], distanceKm, durationMin: minutesForKm(distanceKm) };
}

async function computeGoogleRoute(
  origin: LatLng,
  destination: LatLng,
  travelMode: 'TWO_WHEELER' | 'DRIVE',
): Promise<RouteResult | null> {
  const toWaypoint = (p: LatLng) => ({
    location: { latLng: { latitude: p.latitude, longitude: p.longitude } },
  });
  const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: googleHeaders('routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline'),
    body: JSON.stringify({
      origin: toWaypoint(origin),
      destination: toWaypoint(destination),
      travelMode,
      languageCode: 'es-419',
      regionCode: 'CO',
    }),
  });
  if (!response.ok) return null;
  const json = (await response.json()) as {
    routes?: {
      distanceMeters?: number;
      duration?: string;
      polyline?: { encodedPolyline?: string };
    }[];
  };
  const route = json.routes?.[0];
  if (!route?.polyline?.encodedPolyline || !route.distanceMeters) return null;
  return {
    coordinates: decodePolyline(route.polyline.encodedPolyline),
    distanceKm: route.distanceMeters / 1000,
    durationMin: Math.max(1, Math.ceil(parseInt(route.duration ?? '0', 10) / 60)),
  };
}

/** Ruta real por calles (Google Routes API); si no hay clave o falla, aproximación local. */
export async function getRoute(origin: LatLng, destination: LatLng): Promise<RouteResult> {
  if (GOOGLE_KEY) {
    try {
      const route =
        (await computeGoogleRoute(origin, destination, 'TWO_WHEELER')) ??
        (await computeGoogleRoute(origin, destination, 'DRIVE'));
      if (route) return route;
    } catch {
      // Se usa la aproximación local.
    }
  }
  return straightRoute(origin, destination);
}

/** Zona de operación: Tunja, Paipa, Duitama, Santa Rosa de Viterbo, Sogamoso y las vías entre ellas. */
const SERVICE_REGION = {
  low: { latitude: 5.42, longitude: -73.5 },
  high: { latitude: 5.98, longitude: -72.82 },
};
const REGION_LABEL = 'Boyacá, Colombia';

/** Radio de prioridad: primero lo cercano, sin bloquear municipios vecinos. */
const BIAS_RADIUS_M = 20000;
/** Más lejos que esto no hay cobertura: se descarta (p. ej. otra ciudad del país con la misma dirección). */
const MAX_RESULT_KM = 100;

/** Primero lo que está dentro del radio de prioridad; luego el resto, conservando el orden de Google. */
function rankByProximity(list: PlaceSuggestion[]): PlaceSuggestion[] {
  const inRange = list.filter((p) => p.distanceKm == null || p.distanceKm <= MAX_RESULT_KM);
  const near = inRange.filter((p) => p.distanceKm != null && p.distanceKm * 1000 <= BIAS_RADIUS_M);
  return [...near, ...inRange.filter((p) => !near.includes(p))];
}

/** Token de sesión de Places: agrupa las teclas con la selección final y se cobra como una búsqueda. */
export function newPlacesSession(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function googleAutocomplete(
  input: string,
  near: LatLng,
  sessionToken?: string,
): Promise<PlaceSuggestion[] | null> {
  const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
    method: 'POST',
    headers: googleHeaders(),
    body: JSON.stringify({
      input,
      languageCode: 'es',
      regionCode: 'co',
      includedRegionCodes: ['co'],
      locationBias: { circle: { center: near, radius: BIAS_RADIUS_M } },
      origin: near,
      ...(sessionToken ? { sessionToken } : {}),
    }),
  });
  if (!response.ok) return null;
  const json = (await response.json()) as {
    suggestions?: {
      placePrediction?: {
        placeId: string;
        distanceMeters?: number;
        text?: { text: string };
        structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } };
      };
    }[];
  };
  return (json.suggestions ?? [])
    .map((s) => s.placePrediction)
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({
      id: p.placeId,
      title: p.structuredFormat?.mainText?.text ?? p.text?.text ?? '',
      subtitle: p.structuredFormat?.secondaryText?.text ?? '',
      distanceKm: p.distanceMeters != null ? p.distanceMeters / 1000 : undefined,
    }));
}

/**
 * Sugerencias de direcciones y lugares (Google Places API New o geocodificador local).
 * Normaliza la nomenclatura colombiana y, si no hay resultados, reintenta sin la placa.
 */
export async function searchPlaces(
  query: string,
  near: LatLng,
  sessionToken?: string,
): Promise<PlaceSuggestion[]> {
  if (query.trim().length < 3) return [];
  const normalized = normalizeAddressQuery(query);
  const text = normalized.query || query.trim();

  if (GOOGLE_KEY) {
    try {
      for (const input of [text, ...normalized.fallbacks]) {
        const list = await googleAutocomplete(input, near, sessionToken);
        if (list === null) break;
        const ranked = rankByProximity(list);
        if (ranked.length > 0) return ranked;
      }
    } catch {
      // Se usa el geocodificador local.
    }
  }

  if (Platform.OS === 'web') {
    const { low, high } = SERVICE_REGION;
    const params = new URLSearchParams({
      format: 'jsonv2',
      limit: '6',
      countrycodes: 'co',
      q: text + ', ' + REGION_LABEL,
      viewbox: [low.longitude, high.latitude, high.longitude, low.latitude].join(','),
      bounded: '1',
    });
    const url = 'https://nominatim.openstreetmap.org/search?' + params.toString();
    const response = await fetch(url);
    if (!response.ok) return [];
    const json = (await response.json()) as {
      place_id: number;
      name?: string;
      display_name: string;
      lat: string;
      lon: string;
    }[];
    return json.map((r) => ({
      id: String(r.place_id),
      title: r.name || r.display_name.split(',')[0] || text,
      subtitle: r.display_name,
      coordinate: { latitude: Number(r.lat), longitude: Number(r.lon) },
    }));
  }

  const results = await Location.geocodeAsync(text + ', ' + REGION_LABEL);
  return results.slice(0, 5).map((r, i) => ({
    id: `geo-${i}-${r.latitude}`,
    title: text,
    subtitle: REGION_LABEL,
    coordinate: { latitude: r.latitude, longitude: r.longitude },
  }));
}

export async function resolvePlace(
  suggestion: PlaceSuggestion,
  sessionToken?: string,
): Promise<ResolvedPlace | null> {
  if (suggestion.coordinate) {
    return {
      title: suggestion.title,
      address: suggestion.subtitle,
      coordinate: suggestion.coordinate,
    };
  }
  if (!GOOGLE_KEY) return null;
  const response = await fetch(
    `https://places.googleapis.com/v1/places/${suggestion.id}?languageCode=es${sessionToken ? `&sessionToken=${sessionToken}` : ''}`,
    {
      headers: googleHeaders('location,formattedAddress,displayName'),
    },
  );
  if (!response.ok) return null;
  const json = (await response.json()) as {
    location?: { latitude: number; longitude: number };
    formattedAddress?: string;
    displayName?: { text: string };
  };
  if (!json.location) return null;
  return {
    title: json.displayName?.text ?? suggestion.title,
    address: json.formattedAddress ?? suggestion.subtitle,
    coordinate: json.location,
  };
}

/** Dirección legible para un punto (Google Geocoding o geocodificador local). */
export async function reverseGeocode(point: LatLng): Promise<string> {
  const fallback = `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`;
  try {
    if (GOOGLE_KEY) {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${point.latitude},${point.longitude}&language=es&result_type=street_address|route|premise&key=${GOOGLE_KEY}`,
        { headers: Platform.OS === 'ios' ? { 'X-Ios-Bundle-Identifier': IOS_BUNDLE_ID } : {} },
      );
      const json = (await response.json()) as { results?: { formatted_address: string }[] };
      const address = json.results?.[0]?.formatted_address;
      if (address) return address.split(',').slice(0, 2).join(',').trim();
    }
    if (Platform.OS === 'web') {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${point.latitude}&lon=${point.longitude}`,
      );
      const json = (await response.json()) as {
        address?: { road?: string; house_number?: string; suburb?: string };
      };
      const road = json.address?.road;
      if (road) return [road, json.address?.house_number].filter(Boolean).join(' ');
      return fallback;
    }
    const [place] = await Location.reverseGeocodeAsync(point);
    if (place) {
      return (
        [place.street ?? place.name, place.streetNumber].filter(Boolean).join(' ') ||
        place.district ||
        fallback
      );
    }
  } catch {
    // Se devuelve la coordenada.
  }
  return fallback;
}
