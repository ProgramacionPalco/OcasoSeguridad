import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { visitantesApi } from '@/api/seguridadPalco';
import type { VisitantePersona } from '@/api/types';
import { useConfirm } from '@/components/Confirm';
import { DateNavigator } from '@/components/DateNavigator';
import { AppHeader, MAX_WIDTH, useLayout } from '@/components/layout';
import { useToast } from '@/components/Toast';
import { BitacoraCard, PersonaCard } from '@/components/visitantes';
import { EmptyState, ErrorState, Input, Loading, Segmented, SwitchRow } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { useQuery } from '@/hooks/useQuery';
import { colors, gradients, spacing } from '@/theme';
import { toDateParam } from '@/utils/date';

type Tab = 'dentro' | 'bitacoras';

export default function VisitantesScreen() {
  const { session, nombreGuardia } = useRequiredSession();
  const toast = useToast();
  const confirm = useConfirm();
  const insets = useSafeAreaInsets();
  const { columns, gutter, isTablet, contentWidth } = useLayout();
  const cols = Math.min(columns, 2) as 1 | 2;
  const itemStyle = { width: cols > 1 ? (contentWidth - spacing.lg) / 2 : ('100%' as const) };

  const [tab, setTab] = useState<Tab>('dentro');
  const [busqueda, setBusqueda] = useState('');
  const [soloSucursal, setSoloSucursal] = useState(true);
  const [fecha, setFecha] = useState(new Date());
  const [saliendo, setSaliendo] = useState<number | null>(null);

  const dentro = useQuery(() => visitantesApi.personasDentro());
  const bitacoras = useQuery(() => visitantesApi.bitacoras(toDateParam(fecha)), [fecha.toDateString()]);

  useFocusEffect(
    useCallback(() => {
      dentro.silentReload();
      bitacoras.silentReload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const q = busqueda.trim().toLowerCase();

  const personas = useMemo(() => {
    let list = dentro.data ?? [];
    if (soloSucursal) list = list.filter((p) => p.idSucursal == null || p.idSucursal === session.sucursal.id);
    if (q)
      list = list.filter((p) =>
        [p.nombreCompleto, p.compania, p.visitaA, p.numeroGafete, p.numeroPlacas].filter(Boolean).join(' ').toLowerCase().includes(q),
      );
    return list;
  }, [dentro.data, soloSucursal, q, session.sucursal.id]);

  const listaBitacoras = useMemo(() => {
    let list = bitacoras.data ?? [];
    if (soloSucursal) list = list.filter((b) => b.idSucursal == null || b.idSucursal === session.sucursal.id);
    if (q)
      list = list.filter((b) =>
        [b.folio, b.nombreGuardia, ...(b.personas ?? []).map((p) => `${p.nombreCompleto} ${p.compania}`)].join(' ').toLowerCase().includes(q),
      );
    return list;
  }, [bitacoras.data, soloSucursal, q, session.sucursal.id]);

  const registrarSalida = async (p: VisitantePersona) => {
    const ok = await confirm({
      title: 'Registrar salida',
      message: `¿Confirmas la salida de ${p.nombreCompleto}${p.numeroGafete ? ` (gafete ${p.numeroGafete})` : ''}? Recuerda recoger el gafete.`,
      confirmText: 'Registrar salida',
      tone: 'danger',
      icon: 'exit-outline',
    });
    if (!ok) return;
    setSaliendo(p.id);
    try {
      await visitantesApi.registrarSalida(p.id, nombreGuardia);
      dentro.setData((prev) => (prev ?? []).filter((x) => x.id !== p.id));
      toast(`Salida registrada · ${p.nombreCompleto}`);
      bitacoras.silentReload();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setSaliendo(null);
    }
  };

  const active = tab === 'dentro' ? dentro : bitacoras;

  const header = (
    <View style={{ gap: spacing.md, marginBottom: spacing.lg }}>
      {tab === 'bitacoras' && <DateNavigator value={fecha} onChange={setFecha} />}
      <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Input
            icon="search"
            placeholder={tab === 'dentro' ? 'Buscar por nombre, compañía, gafete o placas' : 'Buscar por folio, guardia o persona'}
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
    </View>
  );

  const empty = active.loading ? (
    <Loading />
  ) : active.error ? (
    <ErrorState message={active.error} onRetry={active.reload} />
  ) : tab === 'dentro' ? (
    <EmptyState
      icon="checkmark-done-circle-outline"
      title={q ? 'Sin coincidencias' : 'No hay visitantes dentro'}
      message={q ? 'Prueba con otro término de búsqueda.' : 'Todas las personas registradas ya marcaron su salida.'}
    />
  ) : (
    <EmptyState icon="document-text-outline" title="Sin bitácoras" message="No hay bitácoras registradas para esta fecha." />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title="Registro de visitantes" subtitle={`${session.sucursal.nombreSucursal} · ${nombreGuardia}`}>
        <View style={{ marginTop: spacing.lg }}>
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { value: 'dentro', label: 'Dentro ahora', icon: 'walk-outline', badge: personas.length },
              { value: 'bitacoras', label: 'Bitácoras', icon: 'document-text-outline' },
            ]}
          />
        </View>
      </AppHeader>

      {tab === 'dentro' ? (
        <FlatList
          key={`dentro-${cols}`}
          data={active.loading || active.error ? [] : personas}
          numColumns={cols}
          keyExtractor={(p) => String(p.id)}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          columnWrapperStyle={cols > 1 ? { gap: spacing.lg } : undefined}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter, paddingBottom: insets.bottom + 110 }]}
          ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
          refreshControl={<RefreshControl refreshing={dentro.refreshing} onRefresh={dentro.refresh} tintColor={colors.gold} colors={[colors.gold]} />}
          renderItem={({ item }) => (
            <View style={itemStyle}>
              <PersonaCard persona={item} onSalida={() => registrarSalida(item)} loading={saliendo === item.id} showSucursal={!soloSucursal} />
            </View>
          )}
        />
      ) : (
        <FlatList
          key={`bit-${cols}`}
          data={active.loading || active.error ? [] : listaBitacoras}
          numColumns={cols}
          keyExtractor={(b) => String(b.id)}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          columnWrapperStyle={cols > 1 ? { gap: spacing.lg } : undefined}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter, paddingBottom: insets.bottom + 110 }]}
          ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
          refreshControl={<RefreshControl refreshing={bitacoras.refreshing} onRefresh={bitacoras.refresh} tintColor={colors.gold} colors={[colors.gold]} />}
          renderItem={({ item }) => (
            <View style={itemStyle}>
              <BitacoraCard bitacora={item} onPress={() => router.push({ pathname: '/visitantes/[id]', params: { id: String(item.id) } })} />
            </View>
          )}
        />
      )}

      <Pressable
        onPress={() => router.push('/visitantes/nueva')}
        style={({ pressed }) => [styles.fab, { bottom: insets.bottom + 24, right: gutter }, pressed && { transform: [{ scale: 0.96 }] }]}
      >
        <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fabInner}>
          <Ionicons name="person-add" size={22} color={colors.onGold} />
          <Text style={{ color: colors.onGold, fontWeight: '800', fontSize: 16 }}>Nueva bitácora</Text>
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
