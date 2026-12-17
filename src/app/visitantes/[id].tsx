import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { visitantesApi } from '@/api/seguridadPalco';
import type { VisitantePersona } from '@/api/types';
import { useConfirm } from '@/components/Confirm';
import { AppHeader, Container, IconButton, useLayout } from '@/components/layout';
import { useToast } from '@/components/Toast';
import { estaDentro, PersonaCard } from '@/components/visitantes';
import { Badge, Button, Card, ErrorState, InfoItem, Loading, SectionTitle } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { useQuery } from '@/hooks/useQuery';
import { colors, font, radius, spacing } from '@/theme';
import { formatDate } from '@/utils/date';

export default function BitacoraDetalleScreen() {
  const { id, nueva } = useLocalSearchParams<{ id: string; nueva?: string }>();
  const { nombreGuardia } = useRequiredSession();
  const toast = useToast();
  const confirm = useConfirm();
  const { isTablet } = useLayout();
  const [saliendo, setSaliendo] = useState<number | null>(null);

  const q = useQuery(() => visitantesApi.bitacora(Number(id)), [id]);
  const b = q.data;
  const personas = b?.personas ?? [];
  const dentro = personas.filter(estaDentro);

  const salida = async (p: VisitantePersona) => {
    const ok = await confirm({
      title: 'Registrar salida',
      message: `¿Confirmas la salida de ${p.nombreCompleto}?`,
      confirmText: 'Registrar salida',
      tone: 'danger',
      icon: 'exit-outline',
    });
    if (!ok) return;
    setSaliendo(p.id);
    try {
      await visitantesApi.registrarSalida(p.id, nombreGuardia);
      toast(`Salida registrada · ${p.nombreCompleto}`);
      await q.silentReload();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setSaliendo(null);
    }
  };

  const salidaTodos = async () => {
    const ok = await confirm({
      title: 'Salida de todo el grupo',
      message: `Se registrará la salida de ${dentro.length} ${dentro.length === 1 ? 'persona' : 'personas'} de esta bitácora.`,
      confirmText: 'Registrar salidas',
      tone: 'danger',
      icon: 'exit-outline',
    });
    if (!ok) return;
    setSaliendo(-1);
    let errores = 0;
    for (const p of dentro) {
      try {
        await visitantesApi.registrarSalida(p.id, nombreGuardia);
      } catch {
        errores++;
      }
    }
    setSaliendo(null);
    toast(errores ? `${errores} salidas no se pudieron registrar` : 'Salidas registradas', errores ? 'error' : 'success');
    q.silentReload();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={b?.folio || (q.loading ? 'Cargando…' : `Bitácora #${id}`)}
        subtitle={b ? `${formatDate(b.fechaBitacora)} · ${b.nombreSucursal ?? ''}` : undefined}
        right={nueva ? <IconButton icon="list-outline" label={isTablet ? 'Ver todas' : undefined} onPress={() => router.replace('/visitantes')} /> : undefined}
      />
      {q.loading ? (
        <Loading />
      ) : q.error || !b ? (
        <ErrorState message={q.error ?? 'No se encontró la bitácora.'} onRetry={q.reload} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingVertical: spacing.xl, paddingBottom: 60 }}
          refreshControl={<RefreshControl refreshing={q.refreshing} onRefresh={q.refresh} tintColor={colors.gold} colors={[colors.gold]} />}
        >
          <Container style={{ gap: spacing.xl }}>
            {nueva ? (
              <View style={styles.success}>
                <Ionicons name="checkmark-circle" size={28} color={colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>Bitácora registrada</Text>
                  <Text style={{ color: colors.textMuted, marginTop: 2 }}>Folio {b.folio}. Entrega los gafetes asignados a cada visitante.</Text>
                </View>
              </View>
            ) : null}

            <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: spacing.lg }}>
              <Card style={{ flex: 1.3 }}>
                <SectionTitle title="Resumen" icon="clipboard-outline" right={<Badge tone={b.estatus === 'Abierta' ? 'info' : 'neutral'} label={b.estatus ?? '—'} />} />
                <View style={{ gap: 10 }}>
                  <InfoItem icon="shield-outline" label="Guardia" value={b.nombreGuardia} />
                  <InfoItem icon="person-outline" label="Gerente de seguridad" value={b.nombreGerenteSeguridad} />
                  <InfoItem icon="business-outline" label="Sucursal" value={b.nombreSucursal} />
                  <InfoItem icon="calendar-outline" label="Fecha" value={formatDate(b.fechaBitacora)} />
                </View>
                {b.sePresentoPercance ? (
                  <View style={[styles.note, { backgroundColor: colors.dangerSoft }]}>
                    <Ionicons name="warning" size={16} color={colors.danger} />
                    <Text style={{ color: colors.danger, fontWeight: '700' }}>Se reportó un percance</Text>
                  </View>
                ) : null}
                {b.comentariosGenerales ? (
                  <View style={styles.note}>
                    <Ionicons name="chatbox-outline" size={16} color={colors.textFaint} />
                    <Text style={{ color: colors.textMuted, flex: 1 }}>{b.comentariosGenerales}</Text>
                  </View>
                ) : null}
              </Card>
              <View style={{ flex: 1, gap: spacing.lg, flexDirection: isTablet ? 'column' : 'row' }}>
                <Kpi label="Personas" value={personas.length} icon="people" />
                <Kpi label="Siguen dentro" value={dentro.length} icon="walk" tone={dentro.length ? colors.success : colors.textFaint} />
              </View>
            </View>

            <View>
              <SectionTitle
                title="Personas"
                icon="people-outline"
                right={
                  dentro.length > 1 ? (
                    <Button title="Salida de todos" icon="exit-outline" variant="danger" size="sm" onPress={salidaTodos} loading={saliendo === -1} />
                  ) : null
                }
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.sm }}>
                {personas.map((p) => (
                  <View key={p.id} style={{ width: isTablet ? '50%' : '100%', padding: spacing.sm }}>
                    <PersonaCard persona={p} onSalida={() => salida(p)} loading={saliendo === p.id} />
                  </View>
                ))}
              </View>
            </View>
          </Container>
        </ScrollView>
      )}
    </View>
  );
}

function Kpi({ label, value, icon, tone = colors.gold }: { label: string; value: number; icon: any; tone?: string }) {
  return (
    <Card style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: tone + '22', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={22} color={tone} />
      </View>
      <View>
        <Text style={[font.h1, { color: colors.text }]}>{value}</Text>
        <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 15 }}>{label}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  success: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: colors.success,
  },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: radius.md, backgroundColor: colors.bgElevated, marginTop: spacing.md },
});
