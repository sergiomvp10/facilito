import type { LatLng } from './geo';
import { supabase } from './supabase';

/** Si no se puede verificar (sin red), se deja pasar: el servidor valida al reservar. */
export async function isInServiceArea(point: LatLng, pickup = false): Promise<boolean> {
  const { data, error } = await supabase.rpc('in_service_area', {
    p_lat: point.latitude,
    p_lng: point.longitude,
    p_pickup: pickup,
  });
  return error ? true : data !== false;
}

export const PICKUP_OUT_OF_AREA_MESSAGE =
  'La recogida debe estar dentro de Tunja, Paipa, Duitama, Santa Rosa de Viterbo o Sogamoso.';

export const OUT_OF_AREA_MESSAGE =
  'Por ahora Facilito opera en Tunja, Paipa, Duitama, Santa Rosa de Viterbo, Sogamoso y las vías entre ellas.';
