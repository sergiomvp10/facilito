import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { router, usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { registerForPush } from '@/lib/push';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';

type Kind =
  | 'driver_assigned'
  | 'driver_near'
  | 'driver_arrived'
  | 'driver_waiting'
  | 'trip_started'
  | 'trip_completed'
  | 'trip_cancelled';

interface Alert {
  id: string;
  ride_id: string;
  kind: Kind;
  title: string;
  body: string;
}

const ICONS: Record<Kind, keyof typeof Ionicons.glyphMap> = {
  driver_assigned: 'bicycle',
  driver_near: 'time-outline',
  driver_arrived: 'location',
  driver_waiting: 'hourglass-outline',
  trip_started: 'navigate',
  trip_completed: 'flag',
  trip_cancelled: 'close-circle-outline',
};

const URGENT: Kind[] = ['driver_near', 'driver_arrived', 'driver_waiting', 'trip_cancelled'];
const VISIBLE_MS = 6000;

function buzz(kind: Kind) {
  if (Platform.OS === 'web') return;
  void Haptics.notificationAsync(
    kind === 'trip_cancelled'
      ? Haptics.NotificationFeedbackType.Error
      : URGENT.includes(kind)
        ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Success,
  );
}

function openRide(rideId: string) {
  router.push({ pathname: '/(passenger)/ride/[id]', params: { id: rideId } });
}

/** Avisos del viaje en tiempo real para el pasajero: banner, vibración y apertura desde la push. */
export function RideAlerts() {
  const { session } = useSession();
  const userId = session?.user.id;
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [alert, setAlert] = useState<Alert | null>(null);
  const [slide] = useState(() => new Animated.Value(0));
  const response = Notifications.useLastNotificationResponse();
  const handledResponse = useRef<string | null>(null);

  useEffect(() => {
    if (userId) void registerForPush();
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`ride-alerts-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'ride_notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const next = payload.new as Alert;
          buzz(next.kind);
          setAlert(next);
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    if (!alert) return;
    Animated.spring(slide, { toValue: 1, useNativeDriver: true }).start();
    const id = setTimeout(() => setAlert(null), VISIBLE_MS);
    return () => clearTimeout(id);
  }, [alert, slide]);

  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { identifier, content } = response.notification.request;
    const rideId = (content.data as { ride_id?: unknown } | undefined)?.ride_id;
    if (handledResponse.current === identifier || typeof rideId !== 'string' || !userId) return;
    handledResponse.current = identifier;
    if (!pathname.endsWith(`/ride/${rideId}`)) openRide(rideId);
  }, [response, userId, pathname]);

  if (!alert) return null;

  const onRideScreen = pathname.endsWith(`/ride/${alert.ride_id}`);
  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + 8,
        left: 12,
        right: 12,
        opacity: slide,
        transform: [
          { translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) },
        ],
      }}
    >
      <Pressable
        accessibilityRole="alert"
        onPress={() => {
          setAlert(null);
          if (!onRideScreen) openRide(alert.ride_id);
        }}
        className="flex-row items-center gap-3 rounded-3xl border border-floating-line bg-floating px-4 py-3 active:opacity-80"
        style={{ shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 16, elevation: 12 }}
      >
        <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
          <Ionicons name={ICONS[alert.kind]} size={20} color="#000000" />
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-white">{alert.title}</Text>
          <Text className="mt-0.5 text-sm text-white/60" numberOfLines={2}>
            {alert.body}
          </Text>
        </View>
        <Ionicons
          name="close"
          size={18}
          color="rgba(255,255,255,0.4)"
          onPress={() => setAlert(null)}
        />
      </Pressable>
    </Animated.View>
  );
}
