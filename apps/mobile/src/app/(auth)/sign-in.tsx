import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { phoneSchema } from '@facilito/shared';

import { PrimaryButton } from '@/components/ui/buttons';
import { Segmented } from '@/components/ui/segmented';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { errorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase';

type Method = 'phone' | 'email';

// Cuenta de pasajero de supabase/seed.sql; el botón solo existe en desarrollo (Expo Go).
const DEMO_ACCOUNT = { email: 'pasajero@facilito.test', password: 'Facilito123!' };

export default function SignInScreen() {
  const [method, setMethod] = useState<Method>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const done = () => router.replace('/');

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    setLoading(true);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      const parsed = phoneSchema.safeParse(phone);
      if (!parsed.success) throw new Error('Escribe un celular colombiano válido (10 dígitos).');
      const { error: e } = await supabase.auth.signInWithOtp({ phone: parsed.data });
      if (e) throw e;
      setCodeSent(true);
    });

  const verifyCode = () =>
    run(async () => {
      const parsed = phoneSchema.parse(phone);
      const { error: e } = await supabase.auth.verifyOtp({
        phone: parsed,
        token: code.trim(),
        type: 'sms',
      });
      if (e) throw e;
      done();
    });

  const emailAuth = () =>
    run(async () => {
      const credentials = { email: email.trim().toLowerCase(), password };
      const { error: e } = creating
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials);
      if (e) throw e;
      done();
    });

  const demoSignIn = () =>
    run(async () => {
      const { error: e } = await supabase.auth.signInWithPassword(DEMO_ACCOUNT);
      if (e) throw e;
      done();
    });

  return (
    <Screen>
      <View className="mt-16 mb-8">
        <Text className="text-[40px] font-bold tracking-tight text-white">Facilito</Text>
        <Text className="mt-2 text-[17px] text-secondary">
          Tu moto en minutos en Tunja, Paipa, Duitama, Santa Rosa y Sogamoso.
        </Text>
      </View>

      <Segmented
        value={method}
        onChange={(m) => {
          setMethod(m);
          setError(null);
        }}
        options={[
          { value: 'phone', label: 'Celular' },
          { value: 'email', label: 'Email' },
        ]}
      />

      {method === 'phone' ? (
        <View className="gap-3">
          <TextField
            label="Número de celular"
            prefix="+57"
            placeholder="300 000 0000"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            value={phone}
            onChangeText={setPhone}
            editable={!codeSent}
            maxLength={13}
          />
          {codeSent ? (
            <TextField
              label="Código de 6 dígitos"
              placeholder="000000"
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              value={code}
              onChangeText={setCode}
              maxLength={6}
            />
          ) : null}
          {error ? <Text className="text-[14px] text-danger">{error}</Text> : null}
          <PrimaryButton
            title={codeSent ? 'Verificar código' : 'Enviar código'}
            loading={loading}
            disabled={codeSent ? code.trim().length !== 6 : phone.replace(/\D/g, '').length < 10}
            onPress={codeSent ? verifyCode : sendCode}
          />
          {codeSent ? (
            <PrimaryButton
              title="Cambiar número"
              variant="outline"
              onPress={() => {
                setCodeSent(false);
                setCode('');
              }}
            />
          ) : null}
        </View>
      ) : (
        <View className="gap-3">
          <TextField
            label="Email"
            placeholder="tu@correo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
          />
          <TextField
            label="Contraseña"
            placeholder="Mínimo 6 caracteres"
            secureTextEntry
            autoComplete={creating ? 'new-password' : 'current-password'}
            textContentType={creating ? 'newPassword' : 'password'}
            value={password}
            onChangeText={setPassword}
          />
          {error ? <Text className="text-[14px] text-danger">{error}</Text> : null}
          <PrimaryButton
            title={creating ? 'Crear cuenta' : 'Iniciar sesión'}
            loading={loading}
            disabled={!email.includes('@') || password.length < 6}
            onPress={emailAuth}
          />
          <PrimaryButton
            title={creating ? 'Ya tengo cuenta' : 'Crear una cuenta nueva'}
            variant="outline"
            onPress={() => setCreating((c) => !c)}
          />
        </View>
      )}

      {__DEV__ ? (
        <PrimaryButton
          title="Prueba"
          variant="gold"
          className="mt-3"
          loading={loading}
          onPress={demoSignIn}
        />
      ) : null}

      <Text className="mt-4 text-center text-[12px] text-secondary">
        Al continuar aceptas los <LegalLink section="terms">Términos y Condiciones</LegalLink> y la{' '}
        <LegalLink section="privacy">Política de Privacidad</LegalLink> de Facilito.
      </Text>
    </Screen>
  );
}

function LegalLink({ section, children }: { section: 'terms' | 'privacy'; children: string }) {
  return (
    <Text
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/account/legal', params: { section } })}
      className="font-semibold text-white underline"
    >
      {children}
    </Text>
  );
}
