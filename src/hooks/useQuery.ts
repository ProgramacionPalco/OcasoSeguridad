import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

function sameDeps(a: unknown[], b: unknown[]) {
  return a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
}

/** Carga de datos simple con estados de carga, error y recarga (pull‑to‑refresh). */
export function useQuery<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fnRef = useRef(fn);
  const reqId = useRef(0);

  // Mantener la última función sin escribir el ref durante el render.
  useLayoutEffect(() => {
    fnRef.current = fn;
  });

  // Si cambian las dependencias, marcar "cargando" durante el render
  // (patrón recomendado por React) en lugar de hacerlo dentro del effect.
  const [prevDeps, setPrevDeps] = useState(deps);
  if (!sameDeps(prevDeps, deps)) {
    setPrevDeps(deps);
    setLoading(true);
  }

  // Ejecuta la petición; solo actualiza estado después del await.
  const execute = useCallback(async (id: number) => {
    try {
      const result = await fnRef.current();
      if (id === reqId.current) {
        setData(result);
        setError(null);
      }
    } catch (e: any) {
      if (id === reqId.current) setError(e?.message ?? 'Error desconocido');
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const run = useCallback(
    (mode: 'load' | 'refresh' | 'silent') => {
      const id = ++reqId.current;
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      return execute(id);
    },
    [execute],
  );

  useEffect(() => {
    execute(++reqId.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return {
    data,
    error,
    loading,
    refreshing,
    reload: () => run('load'),
    refresh: () => run('refresh'),
    silentReload: () => run('silent'),
    setData,
  };
}
