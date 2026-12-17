import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pasesSalidaApi } from '@/api/seguridadPalco';
import type { PaseSalida } from '@/api/types';
import { useConfirm } from '@/components/Confirm';
import { AppHeader, MAX_WIDTH, useLayout } from '@/components/layout';
import { PaseCard, paseConRegreso } from '@/components/pases';
import { useToast } from '@/components/Toast';
import { EmptyState, ErrorState, Input, Loading, Segmented } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { useQuery } from '@/hooks/useQuery';
import { colors, spacing } from '@/theme';

type Tab = 'salir' | 'fuera';

// Los pases se autorizan en otro sistema (jefe y RH); se consulta seguido
// mientras la pantalla está abierta para que el guardia vea las firmas nuevas.
const REFRESCO_MS = 30000;

export default function PasesSalidaScreen() {
  const { session, nombreGuardia } = useRequiredSession();
  const toast = useToast();
  const confirm = useConfirm();
  const insets = useSafeAreaInsets();
  const { columns, gutter, isTablet, contentWidth } = useLayout();
  const cols = Math.min(columns, 2) as 1 | 2;
  const itemStyle = { width: cols > 1 ? (contentWidth - spacing.lg) / 2 : ('100%' as const) };

  const [tab, setTab] = useState<Tab>('salir');
  const [busqueda, setBusqueda] = useState('');
  const [procesando, setProcesando] = useState<number | null>(null);

  const idSucursal = session.sucursal.id;
  const porSalir = useQuery(() => pasesSalidaApi.recientes(idSucursal), [idSucursal]);
  const fuera = useQuery(() => pasesSalidaApi.pendientes(idSucursal), [idSucursal]);

  useFocusEffect(
    useCallback(() => {
      porSalir.silentReload();
      fuera.silentReload();
      const t = setInterval(() => {
        porSalir.silentReload();
        fuera.silentReload();
      }, REFRESCO_MS);
      return () => clearInterval(t);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const q = busqueda.trim().toLowerCase();
  const filtrar = useCallback(
    (lista: PaseSalida[] | null) =>
      (lista ?? []).filter((p) => !q || [p.nombreEmpleado, p.motivo, p.comentario].filter(Boolean).join(' ').toLowerCase().includes(q)),
    [q],
  );

  const listaSalir = useMemo(() => filtrar(porSalir.data), [porSalir.data, filtrar]);
  const listaFuera = useMemo(() => filtrar(fuera.data), [fuera.data, filtrar]);

  const registrarSalida = async (p: PaseSalida) => {
    const ok = await confirm({
      title: 'Registrar salida',
      message: `¿Confirmas la salida de ${p.nombreEmpleado ?? 'el empleado'}?\nMotivo: ${p.motivo || '—'}${
        paseConRegreso(p) ? '\nEste pase es con regreso.' : '\nEste pase es sin regreso.'
      }`,
      confirmText: 'Registrar salida',
      tone: 'danger',
      icon: 'exit-outline',
    });
    if (!ok) return;
    setProcesando(p.id);
    try {
      await pasesSalidaApi.registrarSalida(p.id);
      porSalir.setData((prev) => (prev ?? []).filter((x) => x.id !== p.id));
      toast(`Salida registrada · ${p.nombreEmpleado ?? ''}`);
      fuera.silentReload();
    } catch (e: any) {
      toast(e.message, 'error');
      porSalir.silentReload();
    } finally {
      setProcesando(null);
    }
  };

  const registrarRegreso = async (p: PaseSalida) => {
    const ok = await confirm({
      title: 'Registrar regreso',
      message: `¿Confirmas que ${p.nombreEmpleado ?? 'el empleado'} ya regresó?`,
      confirmText: 'Registrar regreso',
      tone: 'success',
      icon: 'enter-outline',
    });
    if (!ok) return;
    setProcesando(p.id);
    try {
      await pasesSalidaApi.registrarRegreso(p.id);
      fuera.setData((prev) => (prev ?? []).filter((x) => x.id !== p.id));
      toast(`Regreso registrado · ${p.nombreEmpleado ?? ''}`);
    } catch (e: any) {
      toast(e.message, 'error');
      fuera.silentReload();
    } finally {
      setProcesando(null);
    }
  };

  const active = tab === 'salir' ? porSalir : fuera;
  const datos = tab === 'salir' ? listaSalir : listaFuera;

  const header = (
    <View style={{ marginBottom: spacing.lg, maxWidth: isTablet ? 640 : undefined }}>
      <Input
        icon="search"
        placeholder="Buscar por empleado, motivo o comentario"
        value={busqueda}
        onChangeText={setBusqueda}
        autoCorrect={false}
        clearButtonMode="while-editing"
      />
    </View>
  );

  const empty = active.loading ? (
    <Loading />
  ) : active.error ? (
    <ErrorState message={active.error} onRetry={active.reload} />
  ) : q ? (
    <EmptyState icon="search-outline" title="Sin coincidencias" message="Prueba con otro término de búsqueda." />
  ) : tab === 'salir' ? (
    <EmptyState icon="checkmark-done-circle-outline" title="No hay pases por salir" message="Aquí aparecen los pases de hoy en cuanto tienen las firmas del empleado, el jefe y Recursos Humanos." />
  ) : (
    <EmptyState icon="home-outline" title="Nadie pendiente de regresar" message="No hay empleados fuera con regreso pendiente." />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title="Pases de salida" subtitle={`${session.sucursal.nombreSucursal} · ${nombreGuardia}`}>
        <View style={{ marginTop: spacing.lg }}>
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { value: 'salir', label: 'Por salir', icon: 'exit-outline', badge: porSalir.data?.length ?? 0 },
              { value: 'fuera', label: 'Fuera', icon: 'walk-outline', badge: fuera.data?.length ?? 0 },
            ]}
          />
        </View>
      </AppHeader>

      <FlatList
        key={`${tab}-${cols}`}
        data={active.loading || active.error ? [] : datos}
        numColumns={cols}
        keyExtractor={(p) => String(p.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        columnWrapperStyle={cols > 1 ? { gap: spacing.lg } : undefined}
        contentContainerStyle={[styles.list, { paddingHorizontal: gutter, paddingBottom: insets.bottom + 40 }]}
        ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
        refreshControl={<RefreshControl refreshing={active.refreshing} onRefresh={active.refresh} tintColor={colors.gold} colors={[colors.gold]} />}
        renderItem={({ item }) => (
          <View style={itemStyle}>
            <PaseCard
              pase={item}
              loading={procesando === item.id}
              onSalida={tab === 'salir' ? () => registrarSalida(item) : undefined}
              onRegreso={tab === 'fuera' ? () => registrarRegreso(item) : undefined}
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: spacing.xl, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
