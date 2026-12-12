import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/ui/card';

/** Estrellas de 1 a 5 y comentario público opcional. */
export function RatingForm({
  rating,
  onRatingChange,
  comment,
  onCommentChange,
}: {
  rating: number;
  onRatingChange: (rating: number) => void;
  comment: string;
  onCommentChange: (comment: string) => void;
}) {
  return (
    <Card className="items-center gap-4 p-5">
      <View className="flex-row gap-3">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            onPress={() => onRatingChange(n)}
            accessibilityRole="button"
            accessibilityLabel={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
            accessibilityState={{ selected: n === rating }}
            hitSlop={6}
          >
            <Ionicons
              name={n <= rating ? 'star' : 'star-outline'}
              size={36}
              color={n <= rating ? '#D4B886' : '#3A3A3A'}
            />
          </Pressable>
        ))}
      </View>
      <TextInput
        value={comment}
        onChangeText={onCommentChange}
        placeholder="Deja un comentario (opcional)"
        placeholderTextColor="#525252"
        keyboardAppearance="dark"
        multiline
        maxLength={300}
        className="min-h-[80px] w-full rounded-2xl border border-line bg-black p-3 text-[15px] text-white"
      />
      <View className="w-full flex-row items-center gap-1.5">
        <Ionicons name="globe-outline" size={13} color="#8E8E93" />
        <Text className="flex-1 text-[12px] text-secondary">
          Tu comentario será público en su perfil, con tu primer nombre.
        </Text>
        <Text className="text-[12px] text-secondary">{comment.length}/300</Text>
      </View>
    </Card>
  );
}
