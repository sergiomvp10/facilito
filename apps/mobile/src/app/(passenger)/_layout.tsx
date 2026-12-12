import { Redirect, Stack } from 'expo-router';

import { RideAlerts } from '@/components/ride/ride-alerts';
import { BackgroundLayout } from '@/components/ui/app-background';
import { useSession } from '@/lib/session';

export default function PassengerLayout() {
  const { loading, session } = useSession();
  if (!loading && !session) return <Redirect href="/(auth)/sign-in" />;
  return (
    <>
      <Stack
        screenLayout={BackgroundLayout}
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#000000' } }}
      >
        <Stack.Screen name="search" options={{ presentation: 'modal' }} />
        <Stack.Screen name="pin" options={{ presentation: 'fullScreenModal' }} />
      </Stack>
      <RideAlerts />
    </>
  );
}
