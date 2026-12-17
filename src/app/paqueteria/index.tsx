import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { paqueteriaApi } from '@/api/seguridadPalco';
import type { Paquete } from '@/api/types';
import { DateNavigator } from '@/components/DateNavigator';
import { AppHeader, MAX_WIDTH, useLayout } from '@/components/layout';
import { PaqueteCard } from '@/components/paqueteria';
import { ChipGroup, EmptyState, ErrorState, Input, Loading, Segmented, SwitchRow } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { useQuery } from '@/hooks/useQuery';
import { colors, gradients, spacing } from '@/theme';
import { parseLocal, toDateParam } from '@/utils/date';

type Tab = 'pendientes' | 'historial';
type Filtro = 'todos' | 'Pendiente' | 'EnRecepcion';

const porFechaDesc = (a: Paquete, b: Paquete) => (parseLocal(b.fechaRecepcion)?.getTime() ?? 0) - (parseLocal(a.fechaRecepcion)?.getTime() ?? 0);

export default function PaqueteriaScreen() {
  const { session, nombreGuardia } = useRequiredSession();
  const insets = useSafeAreaInsets();
  const { columns, gutter, isTablet, contentWidth } = useLayout();
  const cols = Math.min(columns, 2) as 1 | 2;
  const itemStyle = { width: cols > 1 ? (contentWidth - spacing.lg) / 2 : ('100%' as const) };

  const [tab, setTab] = useState<Tab>('pendientes');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [soloSucursal, setSoloSucursal] = useState(true);
  const [fecha, setFecha] = useState(new Date());

  // El API filtra por un solo estatus: se piden los dos "por entregar" y se combinan.
  const pendientes = useQuery(async () => {
    const [p, r] = await Promise.all([paqueteriaApi.listar({ estatus: 'Pendiente' }), paqueteriaApi.listar({ estatus: 'EnRecepcion' })]);
    return [...p, ...r].sort(porFechaDesc);
  });
  const historial = useQuery(() => paqueteriaApi.listar({ fecha: toDateParam(fecha) }), [fecha.toDateString()]);

  useFocusEffect(
    useCallback(() => {
      pendientes.silentReload();
      historial.silentReload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const q = busqueda.trim().toLowerCase();
  const filtrar = useCallback(
    (list: Paquete[]) => {
      let out = list;
      if (soloSucursal) out = out.filter((p) => p.idSucursal == null || p.idSucursal === session.sucursal.id);
      if (q)
        out = out.filter((p) =>
          [p.folio, p.proveedor, p.destinatario, p.nombrePersonaEntrega, p.comentarios].filter(Boolean).join(' ').toLowerCase().includes(q),
        );
      return out;
    },
    [soloSucursal, q, session.sucursal.id],
  );

  const porEntregar = useMemo(() => filtrar(pendientes.data ?? []), [filtrar, pendientes.data]);
  const conteo = {
    todos: porEntregar.length,
    Pendiente: porEntregar.filter((p) => p.estatus === 'Pendiente').length,
    EnRecepcion: porEntregar.filter((p) => p.estatus === 'EnRecepcion').length,
  };
  const listaPendientes = filtro === 'todos' ? porEntregar : porEntregar.filter((p) => p.estatus === filtro);
  const listaHistorial = useMemo(() => filtrar(historial.data ?? []), [filtrar, historial.data]);

  const active = tab === 'pendientes' ? pendientes : historial;
  const data = tab === 'pendientes' ? listaPendientes : listaHistorial;

  const header = (
    <View style={{ gap: spacing.md, marginBottom: spacing.lg }}>
      {tab === 'historial' && <DateNavigator value={fecha} onChange={setFecha} />}
      <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Input
            icon="search"
            placeholder="Buscar por folio, destinatario, proveedor o repartidor"
            value={busqueda}
            onChangeText={setBusqueda}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
        </View>
        <View style={{ minWidth: isTablet ? 300 : undefined }}>
          <SwitchRow label="Solo mi sucursal" value={soloSucursal} onChange={setSoloSucursal} icon="business-outline" />
        </View>
      </View>
      {tab === 'pendientes' && (
        <ChipGroup<Filtro>
          value={filtro}
          onChange={setFiltro}
          options={[
            { value: 'todos', label: `Todos (${conteo.todos})`, icon: 'layers-outline' },
            { value: 'Pendiente', label: `En caseta (${conteo.Pendiente})`, icon: 'time-outline' },
            { value: 'EnRecepcion', label: `En recepción (${conteo.EnRecepcion})`, icon: 'business-outline' },
          ]}
        />
      )}
    </View>
  );

  const empty = active.loading ? (
    <Loading />
  ) : active.error ? (
    <ErrorState message={active.error} onRetry={active.reload} />
  ) : q ? (
    <EmptyState icon="search-outline" title="Sin coincidencias" message="Prueba con otro término de búsqueda." />
  ) : tab === 'pendientes' ? (
    <EmptyState icon="checkmark-done-circle-outline" title="Todo entregado" message="No hay paquetes pendientes de entregar." />
  ) : (
    <EmptyState icon="cube-outline" title="Sin paquetes" message="No se recibieron paquetes en esta fecha." />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title="Paquetería" subtitle={`${session.sucursal.nombreSucursal} · ${nombreGuardia}`}>
        <View style={{ marginTop: spacing.lg }}>
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { value: 'pendientes', label: 'Por entregar', icon: 'time-outline', badge: porEntregar.length },
              { value: 'historial', label: 'Historial', icon: 'calendar-outline' },
            ]}
          />
        </View>
      </AppHeader>

      <FlatList
        key={`${tab}-${cols}`}
        data={active.loading || active.error ? [] : data}
        numColumns={cols}
        keyExtractor={(p) => String(p.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        columnWrapperStyle={cols > 1 ? { gap: spacing.lg } : undefined}
        contentContainerStyle={[styles.list, { paddingHorizontal: gutter, paddingBottom: insets.bottom + 110 }]}
        ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
        refreshControl={<RefreshControl refreshing={active.refreshing} onRefresh={active.refresh} tintColor={colors.gold} colors={[colors.gold]} />}
        renderItem={({ item }) => (
          <View style={itemStyle}>
            <PaqueteCard
              paquete={item}
              showSucursal={!soloSucursal}
              onPress={() => router.push({ pathname: '/paqueteria/[id]', params: { id: String(item.id) } })}
            />
          </View>
        )}
      />

      <Pressable
        onPress={() => router.push('/paqueteria/nuevo')}
        style={({ pressed }) => [styles.fab, { bottom: insets.bottom + 24, right: gutter }, pressed && { transform: [{ scale: 0.96 }] }]}
      >
        <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fabInner}>
          <Ionicons name="add-circle" size={24} color={colors.onGold} />
          <Text style={{ color: colors.onGold, fontWeight: '800', fontSize: 17 }}>Registrar paquete</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: spacing.xl, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  fab: {
    position: 'absolute',
    borderRadius: 30,
    shadowColor: colors.gold,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  fabInner: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 60, paddingHorizontal: 24, borderRadius: 30 },
});
