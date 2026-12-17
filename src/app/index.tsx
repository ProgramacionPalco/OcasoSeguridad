import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { visitantesApi } from '@/api/seguridadPalco';
import { useConfirm } from '@/components/Confirm';
import { BrandLogo, Container, IconButton, useLayout } from '@/components/layout';
import { Badge, SectionTitle, type IconName } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { useQuery } from '@/hooks/useQuery';
import { colors, font, gradients, radius, shadow, spacing } from '@/theme';
import { formatDate, formatLongDate, formatTime, greeting, toDateParam } from '@/utils/date';

interface Modulo {
  key: string;
  title: string;
  description: string;
  icon: IconName;
  href?: '/visitantes' | '/paqueteria' | '/empleados' | '/pases';
  accent: string;
}

const MODULOS: Modulo[] = [
  { key: 'vis', title: 'Registro de visitantes', description: 'Bitácoras, entradas y salidas de visitantes', icon: 'people', href: '/visitantes', accent: colors.brand },
  { key: 'paq', title: 'Paquetería', description: 'Recepción, entrega y firma de paquetes', icon: 'cube', href: '/paqueteria', accent: colors.info },
  { key: 'emp', title: 'Bitácora de empleados', description: 'Entradas y salidas con QR del gafete', icon: 'finger-print', href: '/empleados', accent: colors.success },
  { key: 'pas', title: 'Pases de salida', description: 'Pases del día y regresos pendientes', icon: 'exit', href: '/pases', accent: '#B45309' },
];

export default function HomeScreen() {
  const { session, nombreGuardia, cerrar } = useRequiredSession();
  const confirm = useConfirm();
  const insets = useSafeAreaInsets();
  const { columns, isTablet, contentWidth } = useLayout();
  const anchoStats = isTablet ? Math.round(contentWidth * 0.56) : undefined;
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const stats = useQuery(async () => {
    const [dentro, hoy] = await Promise.all([visitantesApi.personasDentro(), visitantesApi.bitacoras(toDateParam(new Date()))]);
    const dentroSucursal = dentro.filter((p) => p.idSucursal == null || p.idSucursal === session.sucursal.id);
    const hoySucursal = hoy.filter((b) => b.idSucursal == null || b.idSucursal === session.sucursal.id);
    return {
      dentro: dentroSucursal.length,
      bitacoras: hoySucursal.length,
      personasHoy: hoySucursal.reduce((n, b) => n + (b.personas?.length ?? 0), 0),
    };
  });

  useFocusEffect(
    useCallback(() => {
      stats.silentReload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const onCerrar = async () => {
    const ok = await confirm({
      title: '¿Cerrar turno?',
      message: `Se cerrará la sesión de ${nombreGuardia} en este dispositivo.`,
      confirmText: 'Cerrar turno',
      tone: 'danger',
      icon: 'log-out-outline',
    });
    if (ok) await cerrar();
  };

  const statValue = (v?: number) => (stats.loading ? '…' : stats.error ? '—' : String(v ?? 0));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        refreshControl={<RefreshControl refreshing={stats.refreshing} onRefresh={stats.refresh} tintColor={colors.brand} colors={[colors.brand]} />}
      >
        <LinearGradient colors={gradients.header} style={{ paddingTop: insets.top + 14, paddingBottom: isTablet ? 26 : 22 }}>
          <Container>
            <View style={styles.topRow}>
              <BrandLogo size={48} />
              <View style={{ flex: 1 }}>
                <Text style={styles.brandName}>OCASO SEGURIDAD</Text>
                <Text style={styles.brandDate} numberOfLines={1}>
                  {isTablet ? `${formatLongDate(now)} · ${formatTime(now)}` : `${formatDate(now)} · ${formatTime(now)}`}
                </Text>
              </View>
              <IconButton icon="settings-outline" onPress={() => router.push('/ajustes')} />
              <IconButton icon="log-out-outline" label={isTablet ? 'Cerrar turno' : undefined} onPress={onCerrar} />
            </View>

            <View style={[styles.heroRow, !isTablet && { flexDirection: 'column', alignItems: 'stretch' }]}>
              <View style={[{ gap: 4 }, isTablet && { flex: 1, minWidth: 0 }]}>
                <Text style={{ color: colors.onBrandMuted, fontSize: 17, fontWeight: '600' }}>{greeting(now)},</Text>
                <Text style={[font.h1, { color: colors.onBrand, fontSize: isTablet ? 32 : 27 }]} numberOfLines={1}>
                  {nombreGuardia}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  <View style={styles.heroChip}>
                    <Ionicons name="business" size={15} color={colors.goldFill} />
                    <Text style={styles.heroChipText}>{session.sucursal.nombreSucursal}</Text>
                  </View>
                  <View style={styles.heroChip}>
                    <View style={styles.liveDot} />
                    <Text style={styles.heroChipText}>Turno activo</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.statsRow, isTablet ? { width: anchoStats } : { marginTop: 18, alignSelf: 'stretch' }]}>
                <Stat icon="walk" label="Visitantes dentro" value={statValue(stats.data?.dentro)} highlight onPress={() => router.push('/visitantes')} />
                <Stat icon="document-text" label="Bitácoras hoy" value={statValue(stats.data?.bitacoras)} />
                <Stat icon="person-add" label="Personas hoy" value={statValue(stats.data?.personasHoy)} />
              </View>
            </View>
            {stats.error && (
              <View style={styles.statsError}>
                <Ionicons name="cloud-offline-outline" size={16} color={colors.goldFill} />
                <Text style={{ color: colors.onBrand, fontSize: 15, fontWeight: '700', flex: 1 }}>{stats.error}</Text>
              </View>
            )}
          </Container>
          <View style={styles.accentLine} />
        </LinearGradient>

        <Container style={{ marginTop: spacing.xl }}>
          <SectionTitle title="Módulos" />
          <View style={styles.grid}>
            {MODULOS.map((m) => (
              <View key={m.key} style={{ width: `${100 / Math.min(columns + (columns === 3 ? 1 : 0), 4)}%`, padding: 7, alignSelf: 'stretch' }}>
                <ModuloCard modulo={m} />
              </View>
            ))}
          </View>
        </Container>
      </ScrollView>
    </View>
  );
}

function Stat({ icon, label, value, highlight, onPress }: { icon: IconName; label: string; value: string; highlight?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.stat, highlight && styles.statHi, pressed && { opacity: 0.85 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
        <Ionicons name={icon} size={17} color={highlight ? colors.onGold : colors.goldFill} style={{ marginTop: 1 }} />
        <Text style={[styles.statLabel, highlight && { color: colors.onGold }]} numberOfLines={2}>
          {label}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Text style={[styles.statValue, highlight && { color: colors.onGold }]}>{value}</Text>
        {onPress && <Ionicons name="arrow-forward-circle" size={24} color={colors.onGold} style={{ marginBottom: 4 }} />}
      </View>
    </Pressable>
  );
}

function ModuloCard({ modulo }: { modulo: Modulo }) {
  const enabled = !!modulo.href;
  return (
    <Pressable
      disabled={!enabled}
      onPress={() => modulo.href && router.push(modulo.href)}
      style={({ pressed }) => [styles.modulo, !enabled && { opacity: 0.6 }, pressed && { transform: [{ scale: 0.98 }], borderColor: modulo.accent }]}
    >
      <View style={[styles.moduloTop, { backgroundColor: modulo.accent }]} />
      <View style={[styles.moduloIcon, { backgroundColor: modulo.accent }]}>
        <Ionicons name={modulo.icon} size={30} color={colors.onAccent} />
      </View>
      <View style={{ gap: 6, flex: 1 }}>
        <Text style={[font.h3, { color: colors.text }]}>{modulo.title}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 15, fontWeight: '500', lineHeight: 21 }}>{modulo.description}</Text>
      </View>
      <View style={styles.moduloFoot}>
        {enabled ? (
          <>
            <Text style={{ color: modulo.accent, fontWeight: '800', fontSize: 16 }}>Abrir</Text>
            <Ionicons name="arrow-forward" size={20} color={modulo.accent} />
          </>
        ) : (
          <Badge label="Próximamente" icon="time-outline" />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandName: { color: colors.goldFill, fontSize: 14, fontWeight: '900', letterSpacing: 1.6 },
  brandDate: { color: colors.onBrandMuted, fontSize: 15, fontWeight: '600', marginTop: 2 },
  heroRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 24, marginTop: 22 },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: colors.brandLine,
  },
  heroChipText: { color: colors.onBrand, fontSize: 15, fontWeight: '700' },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#3DDC84' },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1,
    minWidth: 0,
    gap: 4,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: colors.brandLine,
  },
  statHi: { backgroundColor: colors.goldFill, borderColor: colors.goldFill },
  statLabel: { color: colors.onBrandMuted, fontSize: 14, fontWeight: '700', flexShrink: 1 },
  statValue: { color: colors.onBrand, fontSize: 34, fontWeight: '900', letterSpacing: -0.5 },
  statsError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    padding: 10,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(180, 18, 26, 0.45)',
  },
  accentLine: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: colors.goldFill },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -7 },
  modulo: {
    flex: 1,
    minHeight: 200,
    padding: 20,
    paddingTop: 24,
    gap: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.card,
  },
  moduloTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  moduloIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  moduloFoot: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 },
});
