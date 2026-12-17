import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadApiUrl } from '@/api/client';
import type { Guardia, Sucursal } from '@/api/types';

const KEY = 'ocaso.session';

export interface Session {
  guardia: Guardia;
  sucursal: Sucursal;
  inicio: string;
}

interface SessionCtx {
  ready: boolean;
  session: Session | null;
  nombreGuardia: string;
  iniciar: (guardia: Guardia, sucursal: Sucursal) => Promise<void>;
  cerrar: () => Promise<void>;
}

const Ctx = createContext<SessionCtx | null>(null);

export const nombreCompleto = (g?: Guardia | null) =>
  g ? `${g.nombre ?? ''} ${g.apellidos ?? ''}`.replace(/\s+/g, ' ').trim() : '';

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    (async () => {
      await loadApiUrl();
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setSession(JSON.parse(raw));
      } catch {}
      setReady(true);
    })();
  }, []);

  const iniciar = useCallback(async (guardia: Guardia, sucursal: Sucursal) => {
    const s: Session = { guardia, sucursal, inicio: new Date().toISOString() };
    setSession(s);
    try {
      await AsyncStorage.setItem(KEY, JSON.stringify(s));
    } catch {}
  }, []);

  const cerrar = useCallback(async () => {
    setSession(null);
    try {
      await AsyncStorage.removeItem(KEY);
    } catch {}
  }, []);

  const value = useMemo(
    () => ({ ready, session, nombreGuardia: nombreCompleto(session?.guardia), iniciar, cerrar }),
    [ready, session, iniciar, cerrar],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession debe usarse dentro de SessionProvider');
  return ctx;
}

/** Para pantallas protegidas: la sesión siempre existe ahí. */
export function useRequiredSession() {
  const { session, nombreGuardia, cerrar } = useSession();
  return { session: session as Session, nombreGuardia, cerrar };
}
