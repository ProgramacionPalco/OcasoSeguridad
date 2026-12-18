import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { paqueteriaApi } from '@/api/seguridadPalco';
import type { Paquete, TipoMovimientoPaquete } from '@/api/types';
import { AppHeader, Container, IconButton, useLayout } from '@/components/layout';
import { EntregaModal, estatusInfo, movimientoLabel, siguientePaso, tipoEntregaLabel } from '@/components/paqueteria';
import { useToast } from '@/components/Toast';
import { Badge, Button, Card, ErrorState, InfoItem, Loading, SectionTitle, type IconName } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { useQuery } from '@/hooks/useQuery';
import { colors, font, radius, spacing } from '@/theme';
import { elapsed, formatDate, formatTime } from '@/utils/date';

type Accion = { tipo: TipoMovimientoPaquete } | null;

export default function PaqueteDetalleScreen() {
  const { id, nuevo } = useLocalSearchParams<{ id: string; nuevo?: string }>();
  const { nombreGuardia } = useRequiredSession();
  const toast = useToast();
  const { isTablet } = useLayout();

  const q = useQuery(() => paqueteriaApi.obtener(Number(id)), [id]);
  const p = q.data;

  const [accion, setAccion] = useState<Accion>(null);
  const [guardando, setGuardando] = useState(false);

  // Solo la entrega directa se firma en la app. Lo que pasa por recepción
  // (entrega a recepción y entrega al destinatario) se firma en el sistema web.
  const registrar = async (datos: { nombreRecibe: string; observaciones: string | null; firmaBase64: string }) => {
    if (!p || !accion) return;
    setGuardando(true);
    try {
      await paqueteriaApi.registrarMovimientoConFirma(
        p.id,
        {
          tipoMovimiento: accion.tipo,
          nombreEntrega: nombreGuardia,
          usuarioEntrega: nombreGuardia,
          nombreRecibe: datos.nombreRecibe,
          observaciones: datos.observaciones,
        },
        { base64: datos.firmaBase64, name: `firma-${p.id}.png`, type: 'image/png' },
      );
      setAccion(null);
      toast(`Firma registrada · entregado a ${datos.nombreRecibe}`);
      await q.silentReload();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={p?.folio || (q.loading ? 'Cargando…' : `Paquete #${id}`)}
        subtitle={p ? `${formatDate(p.fechaRecepcion)} · ${formatTime(p.fechaRecepcion)}${p.nombreSucursal ? ` · ${p.nombreSucursal}` : ''}` : undefined}
        right={nuevo ? <IconButton icon="list-outline" label={isTablet ? 'Ver todos' : undefined} onPress={() => router.replace('/paqueteria')} /> : undefined}
      />
      {q.loading ? (
        <Loading />
      ) : q.error || !p ? (
        <ErrorState message={q.error ?? 'No se encontró el paquete.'} onRetry={q.reload} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingVertical: spacing.xl, paddingBottom: 60 }}
          refreshControl={<RefreshControl refreshing={q.refreshing} onRefresh={q.refresh} tintColor={colors.gold} colors={[colors.gold]} />}
        >
          <Container style={{ gap: spacing.xl }}>
            {nuevo ? (
              <View style={styles.success}>
                <Ionicons name="checkmark-circle" size={28} color={colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17 }}>Paquete registrado</Text>
                  <Text style={{ color: colors.textMuted, fontWeight: '600', marginTop: 2 }}>
                    Folio {p.folio}. Anótalo en el paquete para identificarlo.
                  </Text>
                </View>
              </View>
            ) : null}

            <Acciones paquete={p} onAccion={setAccion} />

            <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: spacing.lg, alignItems: isTablet ? 'flex-start' : 'stretch' }}>
              <Card style={{ flex: 1.2 }}>
                <SectionTitle title="Paquete" icon="cube-outline" right={<Badge tone={estatusInfo(p.estatus).tone} icon={estatusInfo(p.estatus).icon} label={estatusInfo(p.estatus).label} />} />
                <Text style={{ color: colors.textFaint, fontSize: 14, fontWeight: '700' }}>PARA</Text>
                <Text style={[font.h2, { color: colors.text, marginBottom: spacing.md }]}>{p.destinatario}</Text>
                <View style={{ gap: 10 }}>
                  <InfoItem icon="car-outline" label="Proveedor" value={p.proveedor} />
                  <InfoItem icon="person-outline" label="Lo entregó" value={p.nombrePersonaEntrega} />
                  <InfoItem icon={p.tipoEntrega === 'Recepcion' ? 'business-outline' : 'walk-outline'} label="Entrega" value={tipoEntregaLabel(p.tipoEntrega)} />
                  <InfoItem
                    icon="shield-checkmark-outline"
                    label="Inspección"
                    value={p.inspeccionado ? `Sí${p.inspeccionadoPor ? ` · ${p.inspeccionadoPor}` : ''}` : 'No inspeccionado'}
                  />
                  <InfoItem icon="business-outline" label="Sucursal" value={p.nombreSucursal} />
                </View>
                {p.comentarios ? (
                  <View style={styles.note}>
                    <Ionicons name="chatbox-outline" size={18} color={colors.textFaint} />
                    <Text style={{ color: colors.textMuted, fontWeight: '600', flex: 1 }}>{p.comentarios}</Text>
                  </View>
                ) : null}
              </Card>

              <Card style={{ flex: 1 }}>
                <SectionTitle title="Seguimiento" icon="git-commit-outline" />
                <Seguimiento paquete={p} />
              </Card>
            </View>
          </Container>
        </ScrollView>
      )}

      <EntregaModal
        visible={!!accion}
        icon="hand-left-outline"
        title="Entregar al destinatario"
        message="Confirma quién recibe el paquete. Si lo recibe otra persona, cambia el nombre. Después firmará de recibido."
        recibeLabel="Recibe"
        recibeInicial={p?.destinatario}
        loading={guardando}
        onCancel={() => setAccion(null)}
        onConfirm={registrar}
      />
    </View>
  );
}

function Acciones({ paquete: p, onAccion }: { paquete: Paquete; onAccion: (a: Accion) => void }) {
  const paso = siguientePaso(p);
  if (!paso) {
    const est = estatusInfo(p.estatus);
    return (
      <View style={[styles.banner, { backgroundColor: p.estatus === 'Entregada' ? colors.successSoft : colors.dangerSoft, borderColor: p.estatus === 'Entregada' ? colors.success : colors.danger }]}>
        <Ionicons name={est.icon} size={28} color={p.estatus === 'Entregada' ? colors.success : colors.danger} />
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17, flex: 1 }}>
          {p.estatus === 'Entregada' ? 'Paquete entregado. No hay acciones pendientes.' : `Paquete ${est.label.toLowerCase()}.`}
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.banner, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
      <Ionicons name="arrow-forward-circle" size={32} color={colors.gold} />
      <View style={{ flex: 1, minWidth: 200 }}>
        <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 14 }}>SIGUIENTE PASO · hace {elapsed(p.fechaRecepcion)}</Text>
        <Text style={[font.h3, { color: colors.text }]}>{paso}</Text>
        {p.estatus === 'Pendiente' && p.tipoEntrega === 'Recepcion' && (
          <Text style={{ color: colors.textMuted, fontWeight: '600', fontSize: 15, marginTop: 2 }}>
            Llévalo a recepción. La recepcionista firma de recibido en el sistema web y el paquete pasará a «En recepción».
          </Text>
        )}
        {p.estatus === 'EnRecepcion' && (
          <Text style={{ color: colors.textMuted, fontWeight: '600', fontSize: 15, marginTop: 2 }}>
            El paquete está en recepción. Recepción lo entrega al destinatario desde el sistema web.
          </Text>
        )}
      </View>
      {/* La firma en la app solo aplica a la entrega directa. */}
      {p.estatus === 'Pendiente' && p.tipoEntrega !== 'Recepcion' && (
        <Button title="Entregar con firma" icon="create" size="lg" onPress={() => onAccion({ tipo: 'EntregaADestinatario' })} />
      )}
    </View>
  );
}

function Seguimiento({ paquete: p }: { paquete: Paquete }) {
  const eventos: { key: string; icon: IconName; title: string; when: string; lines: string[]; firma?: boolean; done: boolean }[] = [
    {
      key: 'reg',
      icon: 'cube',
      title: 'Recibido en caseta',
      when: p.fechaRecepcion,
      lines: [p.proveedor + (p.nombrePersonaEntrega ? ` · lo trajo ${p.nombrePersonaEntrega}` : '')],
      done: true,
    },
    ...(p.movimientos ?? []).map((m) => ({
      key: String(m.id),
      icon: (m.tipoMovimiento === 'EntregaARecepcion' ? 'business' : 'checkmark-done') as IconName,
      title: movimientoLabel(m.tipoMovimiento),
      when: m.fechaMovimiento,
      lines: [`Entregó: ${m.nombreEntrega || '—'}  →  Recibió: ${m.nombreRecibe || '—'}`, ...(m.observaciones ? [m.observaciones] : [])],
      firma: !!m.firmaRuta,
      done: true,
    })),
  ];
  const paso = siguientePaso(p);
  if (paso) eventos.push({ key: 'next', icon: 'ellipse-outline', title: paso, when: '', lines: ['Pendiente'], done: false });

  return (
    <View>
      {eventos.map((e, i) => (
        <View key={e.key} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ alignItems: 'center' }}>
            <View style={[styles.dot, e.done ? { backgroundColor: colors.brand } : { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.borderStrong, borderStyle: 'dashed' }]}>
              <Ionicons name={e.icon} size={16} color={e.done ? colors.goldFill : colors.textFaint} />
            </View>
            {i < eventos.length - 1 ? <View style={styles.line} /> : null}
          </View>
          <View style={{ flex: 1, paddingBottom: i < eventos.length - 1 ? spacing.lg : 0, gap: 2 }}>
            <Text style={{ color: e.done ? colors.text : colors.textFaint, fontWeight: '800', fontSize: 16 }}>{e.title}</Text>
            {e.when ? (
              <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 14 }}>
                {formatDate(e.when)} · {formatTime(e.when)}
              </Text>
            ) : null}
            {e.lines.map((l, j) => (
              <Text key={j} style={{ color: colors.textMuted, fontWeight: '600', fontSize: 15 }}>
                {l}
              </Text>
            ))}
            {e.firma ? (
              <View style={{ marginTop: 4 }}>
                <Badge tone="success" icon="create-outline" label="Firma registrada" />
              </View>
            ) : null}
          </View>
        </View>
      ))}
    </View>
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
    borderWidth: 1.5,
    borderColor: colors.success,
  },
  banner: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: 18, borderRadius: radius.lg, borderWidth: 2 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: radius.md, backgroundColor: colors.bg, marginTop: spacing.md },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, flex: 1, backgroundColor: colors.borderStrong, marginVertical: 2 },
});
