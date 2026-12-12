import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from './supabase';

// Con la app abierta el aviso se muestra dentro de la app (RideAlerts); el sistema solo lo guarda en la lista.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

let registeredToken: string | null = null;

/** Pide permiso y asocia el token de push de este celular al usuario actual. */
export async function registerForPush(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('ride', {
        name: 'Tu viaje',
        // eslint-disable-next-line import/namespace -- se reexporta desde un archivo de tipos
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 150, 250],
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const { error } = await supabase.rpc('register_push_token', {
      p_token: token,
      p_platform: Platform.OS,
    });
    if (!error) registeredToken = token;
  } catch {
    // Sin push (Expo Go en Android, simulador o permiso negado) los avisos llegan igual con la app abierta.
  }
}

/** Desvincula este celular antes de cerrar sesión para que no reciba avisos de la cuenta anterior. */
export async function unregisterPush(): Promise<void> {
  if (!registeredToken) return;
  const token = registeredToken;
  registeredToken = null;
  await supabase.rpc('unregister_push_token', { p_token: token }).then(
    () => undefined,
    () => undefined,
  );
}
