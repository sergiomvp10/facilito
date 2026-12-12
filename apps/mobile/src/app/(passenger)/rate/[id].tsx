import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { formatCOP, PAYMENT_METHOD_LABELS } from '@facilito/shared';

import { PaymentQr } from '@/components/ride/payment-qr';
import { RatingForm } from '@/components/ride/rating-form';
import { PrimaryButton } from '@/components/ui/buttons';
import { Card, Divider } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { errorMessage, formatKm } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { tripDraft } from '@/lib/trip-draft';
import { useRide } from '@/lib/use-ride';

const tabular = { fontVariant: ['tabular-nums' as const] };

export default function RateRideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ride } = useRide(id);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [payKey, setPayKey] = useState<string | null>(null);
  const [driverName, setDriverName] = useState('tu conductor');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ride) return;
    supabase.rpc('get_ride_driver', { p_ride_id: ride.id }).then(({ data }) => {
      const d = data?.[0];
      if (!d) return;
      setDriverName(d.full_name);
      setPayKey(
        ride.payment_method === 'nequi'
          ? d.nequi_phone
          : ride.payment_method === 'bre_b'
            ? d.bre_b_key
            : null,
      );
    });
  }, [ride]);

  const finish = () => {
    tripDraft.reset();
    router.replace('/(passenger)');
  };

  const submit = async () => {
    setSaving(true);
    setError(null);
    const { error: e } = await supabase.rpc('rate_ride', {
      p_ride_id: id,
      p_rating: rating,
      p_comment: comment.trim() || undefined,
    });
    setSaving(false);
    if (e) setError(errorMessage(e));
    else finish();
  };

  const fare = Number(ride?.final_fare ?? ride?.estimated_fare ?? 0);

  return (
    <Screen>
      <View className="mt-10 items-center">
        <Ionicons name="checkmark-circle" size={56} color="#D4B886" />
        <Text className="mt-3 text-[28px] font-bold text-white">Llegaste</Text>
        <Text className="mt-1 text-[15px] text-secondary">
          ¿Cómo estuvo tu viaje con {driverName}?
        </Text>
      </View>

      <Card className="gap-3 p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-[15px] text-secondary">
            Total · {ride ? PAYMENT_METHOD_LABELS[ride.payment_method] : ''}
          </Text>
          <Text className="text-[24px] font-semibold text-white" style={tabular}>
            {formatCOP(fare)}
          </Text>
        </View>
        {ride ? (
          <Text className="text-[13px] text-secondary" style={tabular}>
            {formatKm(Number(ride.distance_km))} · {ride.dest_address.split(' · ')[0]}
          </Text>
        ) : null}
        {payKey ? (
          <>
            <Divider />
            <PaymentQr label={PAYMENT_METHOD_LABELS[ride!.payment_method]} value={payKey} />
          </>
        ) : null}
      </Card>

      <RatingForm
        rating={rating}
        onRatingChange={setRating}
        comment={comment}
        onCommentChange={setComment}
      />
      {error ? <Text className="text-[14px] text-danger">{error}</Text> : null}
      <PrimaryButton title="Enviar calificación" loading={saving} onPress={submit} />
      <PrimaryButton title="Ahora no" variant="outline" onPress={finish} />
    </Screen>
  );
}
