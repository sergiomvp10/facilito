import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { AppMode, DriverProfile, Profile } from '@facilito/shared';

import { unregisterPush } from './push';
import { supabase } from './supabase';
import { tripDraft } from './trip-draft';

interface SessionValue {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  driver: DriverProfile | null;
  refresh: () => Promise<void>;
  setMode: (mode: AppMode) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null);
      setDriver(null);
      return;
    }
    const [{ data: profileRow }, { data: driverRow }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('driver_profiles').select('*').eq('user_id', userId).maybeSingle(),
    ]);
    setProfile(profileRow);
    setDriver(driverRow);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadUser(data.session?.user.id);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      // Las direcciones elegidas no deben pasar a la siguiente cuenta que entre en el celular.
      if (event === 'SIGNED_OUT') tripDraft.reset();
      setSession(next);
      // Se difiere para no llamar a Supabase dentro del callback de auth.
      setTimeout(() => void loadUser(next?.user.id), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadUser]);

  const refresh = useCallback(() => loadUser(session?.user.id), [loadUser, session?.user.id]);

  const setMode = useCallback(
    async (mode: AppMode) => {
      if (!session) return;
      const { data, error } = await supabase
        .from('profiles')
        .update({ active_mode: mode })
        .eq('id', session.user.id)
        .select('*')
        .single();
      if (error) throw error;
      setProfile(data);
    },
    [session],
  );

  const signOut = useCallback(async () => {
    await unregisterPush();
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ loading, session, profile, driver, refresh, setMode, signOut }),
    [loading, session, profile, driver, refresh, setMode, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession debe usarse dentro de SessionProvider');
  return value;
}
