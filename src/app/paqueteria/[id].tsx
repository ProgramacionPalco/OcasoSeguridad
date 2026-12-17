import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { paqueteriaApi } from '@/api/seguridadPalco';
import type { Paquete, TipoMovimientoPaquete } from '@/api/types';
import { AppHeader, Container, IconButton, useLayout } from '@/components/layout';
import { estatusInfo, FirmaModal, MovimientoModal, movimientoLabel, siguientePaso, tipoEntregaLabel } from '@/components/paqueteria';
import { useToast } from '@/components/Toast';
import { Badge, Button, Card, ErrorState, InfoItem, Loading, SectionTitle, type IconName } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { useQuery } from '@/hooks/useQuery';
import { colors, font, radius, spacing } from '@/theme';
import { elapsed, formatDate, formatTime } from '@/utils/date';

type Accion = { tipo: TipoMovimientoPaquete; desdeRecepcion?: boolean } | null;

export default function PaqueteDetalleScreen() {
  const { id, nuevo } = useLocalSearchParams<{ id: string; nuevo?: string }>();
  const { nombreGuardia } = useRequiredSession();
  const toast = useToast();
  const { isTablet } = useLayout();

  const q = useQuery(() => paqueteriaApi.obtener(Number(id)), [id]);
  const p = q.data;

  const [accion, setAccion] = useState<Accion>(null);
  const [firmaOpen, setFirmaOpen] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const registrar = async (datos: { nombreRecibe: string; observaciones: string | null }) => {
    if (!p || !accion) return;
    setGuardando(true);
    try {
      const entrega = accion.desdeRecepcion ? 'Recepción' : nombreGuardia;
      await paqueteriaApi.registrarMovimiento(p.id, {
        tipoMovimiento: accion.tipo,
        nombreEntrega: entrega,
        usuarioEntrega: nombreGuardia,
        nombreRecibe: datos.nombreRecibe,
        observaciones: datos.observaciones,
      });
      setAccion(null);
      toast(accion.tipo === 'EntregaARecepcion' ? 'Paquete entregado a recepción' : `Paquete entregado a ${datos.nombreRecibe}`);
      await q.silentReload();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  const guardarFirma = async (uri: string) => {
    if (!p) return;
    setGuardando(true);
    try {
      await paqueteriaApi.registrarFirma(p.id, { uri, name: `firma-${p.id}.png`, type: 'image/png' });
      setFirmaOpen(false);
      toast(`Firma registrada · entregado a ${p.destinatario}`);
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

            <Acciones paquete={p} onAccion={setAccion} onFirma={() => setFirmaOpen(true)} />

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

      <MovimientoModal
        visible={!!accion}
        icon={accion?.tipo === 'EntregaARecepcion' ? 'business-outline' : 'hand-left-outline'}
        title={accion?.tipo === 'EntregaARecepcion' ? 'Entregar a recepción' : 'Entregar al destinatario'}
        message={
          accion?.tipo === 'EntregaARecepcion'
            ? 'Registra el nombre de la persona de recepción que recibe el paquete.'
            : 'Confirma quién recibe el paquete. Si lo recibe otra persona, cambia el nombre.'
        }
        recibeLabel={accion?.tipo === 'EntregaARecepcion' ? 'Recibe en recepción' : 'Recibe'}
        recibeInicial={accion?.tipo === 'EntregaADestinatario' ? p?.destinatario : undefined}
        confirmText="Registrar entrega"
        loading={guardando}
        onCancel={() => setAccion(null)}
        onConfirm={registrar}
      />
      <FirmaModal visible={firmaOpen} nombre={p?.destinatario ?? ''} loading={guardando} onCancel={() => setFirmaOpen(false)} onConfirm={guardarFirma} />
    </View>
  );
}

function Acciones({ paquete: p, onAccion, onFirma }: { paquete: Paquete; onAccion: (a: Accion) => void; onFirma: () => void }) {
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
      </View>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        {p.estatus === 'Pendiente' && p.tipoEntrega === 'Recepcion' && (
          <Button title="Entregar a recepción" icon="business" size="lg" onPress={() => onAccion({ tipo: 'EntregaARecepcion' })} />
        )}
        {p.estatus === 'Pendiente' && p.tipoEntrega !== 'Recepcion' && (
          <Button title="Entregar al destinatario" icon="hand-left" size="lg" onPress={() => onAccion({ tipo: 'EntregaADestinatario' })} />
        )}
        {p.estatus === 'EnRecepcion' && (
          <>
            <Button title="Sin firma" variant="secondary" size="lg" onPress={() => onAccion({ tipo: 'EntregaADestinatario', desdeRecepcion: true })} />
            <Button title="Entregar con firma" icon="create" size="lg" onPress={onFirma} />
          </>
        )}
      </View>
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
