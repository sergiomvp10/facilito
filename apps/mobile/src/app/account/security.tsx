import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';

import { SUPPORT_EMAIL } from '@facilito/shared';

import { AccountScreen } from '@/components/account-screen';
import { PrimaryButton } from '@/components/ui/buttons';
import { Card, Divider } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { errorMessage } from '@/lib/format';
import { useSession } from '@/lib/session';
import { unregisterPush } from '@/lib/push';
import { supabase } from '@/lib/supabase';

export default function SecurityScreen() {
  const { session } = useSession();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const hasEmail = Boolean(session?.user.email);

  const changePassword = async () => {
    if (password.length < 8) {
      Alert.alert('Contraseña muy corta', 'Usa al menos 8 caracteres.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword('');
      Alert.alert('Listo', 'Tu contraseña quedó actualizada.');
    } catch (e) {
      Alert.alert('No se pudo cambiar la contraseña', errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const signOutEverywhere = () =>
    Alert.alert('Cerrar sesión en todos los dispositivos', 'Tendrás que volver a entrar.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar todas',
        style: 'destructive',
        onPress: () => void unregisterPush().then(() => supabase.auth.signOut({ scope: 'global' })),
      },
    ]);

  const row = (
    icon: keyof typeof Ionicons.glyphMap,
    label: string,
    onPress: () => void,
    danger = false,
  ) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row items-center gap-4 px-4 py-4 active:opacity-60"
    >
      <Ionicons name={icon} size={22} color={danger ? '#FF453A' : '#FFFFFF'} />
      <Text className={`flex-1 text-[16px] font-medium ${danger ? 'text-danger' : 'text-white'}`}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={18} color="#8E8E93" />
    </Pressable>
  );

  return (
    <AccountScreen title="Seguridad y privacidad">
      {hasEmail ? (
        <Card className="gap-3 p-4">
          <Text className="text-[15px] font-semibold text-white">Cambiar contraseña</Text>
          <TextField
            label="Nueva contraseña"
            secureTextEntry
            textContentType="newPassword"
            value={password}
            onChangeText={setPassword}
          />
          <PrimaryButton title="Actualizar contraseña" loading={loading} onPress={changePassword} />
        </Card>
      ) : null}
      <Card>
        {row(
          'phone-portrait-outline',
          'Cerrar sesión en todos los dispositivos',
          signOutEverywhere,
        )}
        <Divider />
        {row(
          'trash-outline',
          'Eliminar mi cuenta',
          () =>
            Linking.openURL(
              `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Eliminar mi cuenta Facilito')}`,
            ),
          true,
        )}
      </Card>
      <View className="px-1">
        <Text className="text-[13px] text-secondary">
          Tu celular solo se comparte con el conductor o pasajero de un viaje activo. Tus documentos
          solo los ve el equipo de verificación de Facilito.
        </Text>
      </View>
    </AccountScreen>
  );
}
