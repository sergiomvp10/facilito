import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useEffect, useSyncExternalStore } from 'react';
import { Alert, Linking, Platform } from 'react-native';

import { CITIES } from '@facilito/shared';

import type { LatLng } from './geo';

const FALLBACK: LatLng = { latitude: CITIES.tunja.center.lat, longitude: CITIES.tunja.center.lng };
// Se guarda al pedir el permiso la primera vez: después la app no vuelve a preguntar sola.
// En web el navegador recuerda la respuesta y el mapa no tiene botón para pedirlo otra vez.
const ASKED_KEY = 'facilito.location-permission-asked';
// Una posición más vieja no se muestra al volver a una pantalla (p. ej. después de un viaje).
const STALE_MS = 60_000;

interface LocationState {
  location: LatLng | null;
  permissionDenied: boolean;
}

// Estado compartido por todas las pantallas, para no pedir el permiso en cada una.
let state: LocationState = { location: null, permissionDenied: false };
const listeners = new Set<() => void>();
let started = false;
let inflight: Promise<boolean> | null = null;
let fixedAt = 0;

function update(next: Partial<LocationState>, fresh = false) {
  if (fresh) fixedAt = Date.now();
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

async function locate(prompt: boolean): Promise<boolean> {
  try {
    let { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted' && canAskAgain && prompt) {
      await AsyncStorage.setItem(ASKED_KEY, '1').catch(() => {});
      ({ status, canAskAgain } = await Location.requestForegroundPermissionsAsync());
    }
    if (status !== 'granted') {
      update({ permissionDenied: true, location: state.location ?? FALLBACK });
      if (prompt && !canAskAgain) offerSettings();
      return false;
    }
    const last = await Location.getLastKnownPositionAsync();
    if (last) update({ location: last.coords, permissionDenied: false }, true);
    const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    update({ location: current.coords, permissionDenied: false }, true);
    return true;
  } catch {
    update({ location: state.location ?? FALLBACK });
    return false;
  }
}

function offerSettings() {
  Alert.alert(
    'Ubicación desactivada',
    'Para usar tu ubicación, actívala para Facilito en Ajustes.',
    [
      { text: 'Ahora no', style: 'cancel' },
      { text: 'Abrir Ajustes', onPress: () => void Linking.openSettings() },
    ],
  );
}

function run(task: () => Promise<boolean>) {
  inflight ??= task().finally(() => {
    inflight = null;
  });
  return inflight;
}

function refresh() {
  if (started) {
    if (!inflight && Date.now() - fixedAt > STALE_MS) update({ location: null });
    return run(() => locate(Platform.OS === 'web'));
  }
  started = true;
  return run(async () =>
    locate(Platform.OS === 'web' || !(await AsyncStorage.getItem(ASKED_KEY).catch(() => null))),
  );
}

/** Pide el permiso de ubicación por acción del usuario (p. ej. el botón de centrar el mapa). */
export function requestLocation() {
  started = true;
  return run(() => locate(true));
}

/** Ubicación actual; si no hay permiso, usa el centro de Tunja. */
export function useCurrentLocation() {
  useEffect(() => {
    void refresh();
  }, []);
  return useSyncExternalStore(subscribe, getState);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getState() {
  return state;
}
