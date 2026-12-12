import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { AccountScreen } from '@/components/account-screen';
import { Card, Divider } from '@/components/ui/card';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';

type Role = 'driver' | 'passenger';

interface Summary {
  full_name: string;
  rating_avg: number;
  rating_count: number;
}

interface Review {
  rating: number;
  comment: string;
  author_name: string;
  rated_at: string;
}

function formatDay(date: Date) {
  return date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}

function Stars({ value, size }: { value: number; size: number }) {
  return (
    <View className="flex-row gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons
          key={n}
          name={value >= n ? 'star' : value >= n - 0.5 ? 'star-half' : 'star-outline'}
          size={size}
          color={value >= n - 0.5 ? '#D4B886' : '#3A3A3A'}
        />
      ))}
    </View>
  );
}

/** Calificación y comentarios públicos de un usuario como conductor o pasajero. */
export default function ReviewsScreen() {
  const params = useLocalSearchParams<{ user?: string; role?: string }>();
  const { session, profile } = useSession();
  const own = !params.user || params.user === session?.user.id;
  const userId = params.user || session?.user.id;
  const role: Role =
    params.role === 'driver' || params.role === 'passenger'
      ? params.role
      : profile?.active_mode === 'driver'
        ? 'driver'
        : 'passenger';
  const [summary, setSummary] = useState<Summary | null>(null);
  const [reviews, setReviews] = useState<Review[] | null>(null);

  useEffect(() => {
    if (!userId) return;
    void Promise.all([
      supabase.rpc('get_user_rating', { p_user_id: userId, p_role: role }),
      supabase.rpc('get_user_reviews', { p_user_id: userId, p_role: role }),
    ]).then(([s, r]) => {
      setSummary(s.data?.[0] ?? null);
      setReviews(r.data ?? []);
    });
  }, [userId, role]);

  const title = own
    ? 'Mis calificaciones'
    : `Calificaciones${summary?.full_name ? ` de ${summary.full_name}` : ''}`;
  const count = summary?.rating_count ?? 0;
  const avg = Number(summary?.rating_avg ?? 0);

  return (
    <AccountScreen title={title}>
      {reviews === null ? (
        <ActivityIndicator color="#8E8E93" className="mt-8" />
      ) : (
        <>
          <Card className="items-center gap-2 p-6">
            <Text className="text-[13px] text-secondary">
              {role === 'driver' ? 'Como conductor' : 'Como pasajero'}
            </Text>
            {count ? (
              <>
                <Text
                  className="text-[44px] font-bold text-white"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {avg.toFixed(1)}
                </Text>
                <Stars value={avg} size={20} />
                <Text className="text-[13px] text-secondary">
                  {count} {count === 1 ? 'calificación' : 'calificaciones'}
                </Text>
              </>
            ) : (
              <>
                <Text className="text-[28px] font-bold text-white">Nuevo</Text>
                <Text className="text-center text-[13px] text-secondary">
                  {own ? 'Aún no tienes' : 'Aún no tiene'} calificaciones.
                </Text>
              </>
            )}
          </Card>

          <Text className="mt-2 text-[13px] font-semibold uppercase tracking-wider text-secondary">
            Comentarios
          </Text>
          {reviews.length === 0 ? (
            <Card className="p-6">
              <Text className="text-center text-[14px] text-secondary">
                Todavía no hay comentarios.
              </Text>
            </Card>
          ) : (
            <Card>
              {reviews.map((review, i) => (
                <View key={`${review.rated_at}-${i}`}>
                  {i > 0 ? <Divider /> : null}
                  <View className="gap-1.5 px-4 py-3.5">
                    <View className="flex-row items-center justify-between">
                      <Stars value={review.rating} size={13} />
                      <Text className="text-[12px] text-secondary">
                        {review.author_name} · {formatDay(new Date(review.rated_at))}
                      </Text>
                    </View>
                    <Text className="text-[15px] text-white">{review.comment}</Text>
                  </View>
                </View>
              ))}
            </Card>
          )}
        </>
      )}
    </AccountScreen>
  );
}
