import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { formatCOP, PAYMENT_METHOD_LABELS } from '@facilito/shared';

import { RatingForm } from '@/components/ride/rating-form';
import { PrimaryButton } from '@/components/ui/buttons';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { errorMessage, formatKm } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { useRide } from '@/lib/use-ride';

const tabular = { fontVariant: ['tabular-nums' as const] };

export default function RatePassengerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ride } = useRide(id);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [passengerName, setPassengerName] = useState('tu pasajero');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    supabase.rpc('get_ride_passenger', { p_ride_id: id }).then(({ data }) => {
      const name = data?.[0]?.full_name;
      if (name) setPassengerName(name);
    });
  }, [id]);

  const finish = () => router.replace('/(driver)');

  const submit = async () => {
    setSaving(true);
    setError(null);
    const { error: e } = await supabase.rpc('rate_passenger', {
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
        <Text className="mt-3 text-[28px] font-bold text-white">Viaje finalizado</Text>
        <Text className="mt-1 text-center text-[15px] text-secondary">
          ¿Cómo te fue con {passengerName}?
        </Text>
      </View>

      <Card className="gap-3 p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-[15px] text-secondary">
            Cobrado · {ride ? PAYMENT_METHOD_LABELS[ride.payment_method] : ''}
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
