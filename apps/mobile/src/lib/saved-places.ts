import { searchKey, type Tables } from '@facilito/shared';

import type { LatLng } from './geo';
import { supabase } from './supabase';

export type SavedPlace = Tables<'saved_places'>;
export type SavedKind = 'home' | 'work';

export interface PlaceInput {
  title: string;
  address: string;
  coordinate: LatLng;
}

export const RECENTS_LIMIT = 5;

export async function listSavedPlaces(): Promise<SavedPlace[]> {
  const { data } = await supabase
    .from('saved_places')
    .select('*')
    .order('last_used_at', { ascending: false })
    .limit(60);
  return data ?? [];
}

export async function recordPlaceUse(place: PlaceInput) {
  await supabase.rpc('record_place_use', {
    p_title: place.title,
    p_address: place.address,
    p_lat: place.coordinate.latitude,
    p_lng: place.coordinate.longitude,
  });
}

export async function setSavedPlace(kind: SavedKind, place: PlaceInput) {
  const { error } = await supabase.rpc('set_saved_place', {
    p_kind: kind,
    p_title: place.title,
    p_address: place.address,
    p_lat: place.coordinate.latitude,
    p_lng: place.coordinate.longitude,
  });
  if (error) throw error;
}

export async function deleteSavedPlace(id: string) {
  await supabase.from('saved_places').delete().eq('id', id);
}

export async function clearRecentPlaces() {
  await supabase.from('saved_places').delete().eq('kind', 'frequent');
}

/** Lugares propios que coinciden con lo escrito (sin tildes ni mayúsculas), los más usados primero. */
export function matchSavedPlaces(places: SavedPlace[], query: string, limit = 3): SavedPlace[] {
  const words = searchKey(query).split(' ').filter(Boolean);
  if (words.length === 0) return [];
  return places
    .filter((p) => {
      const key = searchKey(`${p.title} ${p.address}`);
      return words.every((w) => key.includes(w));
    })
    .sort((a, b) => b.uses - a.uses)
    .slice(0, limit);
}

export const toCoordinate = (p: SavedPlace): LatLng => ({ latitude: p.lat, longitude: p.lng });
