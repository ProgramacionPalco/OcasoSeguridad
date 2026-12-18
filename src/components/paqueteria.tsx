import { Ionicons } from '@expo/vector-icons';
import { useRef, useState, type ComponentRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';
import type { Paquete } from '@/api/types';
import { colors, font, radius, shadow, spacing } from '@/theme';
import { elapsed, formatDate, formatTime } from '@/utils/date';
import { Badge, Button, Field, Input, type IconName } from './ui';

// ---------- Catálogos y helpers ----------
type Tone = 'neutral' | 'gold' | 'success' | 'danger' | 'info' | 'warning';

const ESTATUS: Record<string, { label: string; tone: Tone; icon: IconName }> = {
  Pendiente: { label: 'Pendiente', tone: 'warning', icon: 'time-outline' },
  EnRecepcion: { label: 'En recepción', tone: 'info', icon: 'business-outline' },
  Entregada: { label: 'Entregado', tone: 'success', icon: 'checkmark-done' },
  Cancelada: { label: 'Cancelado', tone: 'danger', icon: 'close-circle-outline' },
};

export const estatusInfo = (estatus?: string | null) =>
  ESTATUS[estatus ?? ''] ?? { label: estatus || '—', tone: 'neutral' as Tone, icon: 'help-circle-outline' as IconName };

export const TIPOS_ENTREGA = [
  { value: 'Directa' as const, label: 'Entrega directa', icon: 'person-outline' as IconName },
  { value: 'Recepcion' as const, label: 'Vía recepción', icon: 'business-outline' as IconName },
];

export const tipoEntregaLabel = (t?: string | null) => (t === 'Recepcion' ? 'Vía recepción' : 'Entrega directa');

export const PROVEEDORES = ['DHL', 'FedEx', 'Estafeta', 'UPS', 'Paquetexpress', 'Mercado Libre', 'Amazon', 'Redpack', 'Correos de México'];

export const estaPorEntregar = (p: Paquete) => p.estatus === 'Pendiente' || p.estatus === 'EnRecepcion';

/** Qué le toca hacer al guardia con el paquete. */
export function siguientePaso(p: Paquete): string | null {
  if (p.estatus === 'Pendiente') return p.tipoEntrega === 'Recepcion' ? 'Llevar a recepción' : 'Entregar al destinatario';
  if (p.estatus === 'EnRecepcion') return 'Recepción lo entrega al destinatario';
  return null;
}

export const movimientoLabel = (tipo?: string | null) =>
  tipo === 'EntregaARecepcion' ? 'Entregado a recepción' : tipo === 'EntregaADestinatario' ? 'Entregado al destinatario' : tipo || 'Movimiento';

// ---------- Tarjeta ----------
export function PaqueteCard({ paquete, onPress, showSucursal }: { paquete: Paquete; onPress: () => void; showSucursal?: boolean }) {
  const est = estatusInfo(paquete.estatus);
  const paso = siguientePaso(paquete);
  const ultimo = paquete.movimientos?.[paquete.movimientos.length - 1];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, paso ? { borderLeftColor: colors[est.tone === 'info' ? 'info' : 'warning'] } : { borderLeftColor: colors.success }, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={styles.icon}>
          <Ionicons name="cube" size={24} color={colors.gold} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.gold, fontWeight: '800', fontSize: 15, letterSpacing: 0.3 }}>{paquete.folio || `#${paquete.id}`}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 15, fontWeight: '600', marginTop: 2 }} numberOfLines={1}>
            {formatDate(paquete.fechaRecepcion)} · {formatTime(paquete.fechaRecepcion)}
            {showSucursal && paquete.nombreSucursal ? ` · ${paquete.nombreSucursal}` : ''}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={colors.text} />
      </View>

      <View style={{ gap: 2 }}>
        <Text style={{ color: colors.textFaint, fontSize: 14, fontWeight: '700' }}>PARA</Text>
        <Text style={[font.h3, { color: colors.text }]} numberOfLines={2}>
          {paquete.destinatario}
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
          {paquete.proveedor}
          {paquete.nombrePersonaEntrega ? ` · lo trajo ${paquete.nombrePersonaEntrega}` : ''}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Badge tone={est.tone} icon={est.icon} label={est.label} />
        <Badge icon={paquete.tipoEntrega === 'Recepcion' ? 'business-outline' : 'person-outline'} label={tipoEntregaLabel(paquete.tipoEntrega)} />
        {paquete.inspeccionado ? <Badge tone="success" icon="shield-checkmark-outline" label="Inspeccionado" /> : null}
      </View>

      {paso ? (
        <View style={styles.next}>
          <Ionicons name="arrow-forward-circle" size={20} color={colors.gold} />
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15, flex: 1 }}>{paso}</Text>
          <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 14 }}>hace {elapsed(paquete.fechaRecepcion)}</Text>
        </View>
      ) : ultimo ? (
        <Text style={{ color: colors.textMuted, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
          Recibió <Text style={{ color: colors.text, fontWeight: '800' }}>{ultimo.nombreRecibe}</Text> · {formatTime(ultimo.fechaMovimiento)}
        </Text>
      ) : null}
    </Pressable>
  );
}

// ---------- Modal de entrega: datos de quien recibe + firma ----------
type DatosEntrega = { nombreRecibe: string; observaciones: string | null };

/**
 * Paso 1: nombre de quien recibe y observaciones. Paso 2: firma.
 * Ambos pasos viven en el mismo Modal (encadenar dos Modal falla en iOS).
 */
export function EntregaModal({
  visible,
  title,
  message,
  icon,
  recibeLabel,
  recibeInicial,
  loading,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  message?: string;
  icon: IconName;
  recibeLabel: string;
  recibeInicial?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (datos: DatosEntrega & { firmaBase64: string }) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      {visible ? (
        <EntregaPasos
          title={title}
          message={message}
          icon={icon}
          recibeLabel={recibeLabel}
          recibeInicial={recibeInicial}
          loading={loading}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      ) : null}
    </Modal>
  );
}

// Se monta al abrir el modal, así el estado inicial siempre toma los valores actuales.
function EntregaPasos(props: Omit<Parameters<typeof EntregaModal>[0], 'visible'>) {
  const { recibeInicial, loading, onCancel, onConfirm } = props;
  const [datos, setDatos] = useState<DatosEntrega | null>(null);
  const [firmar, setFirmar] = useState(false);

  if (firmar && datos) {
    return (
      <FirmaPad
        nombre={datos.nombreRecibe}
        loading={loading}
        cancelText="Atrás"
        onCancel={() => setFirmar(false)}
        onConfirm={(firmaBase64) => onConfirm({ ...datos, firmaBase64 })}
      />
    );
  }
  return (
    <MovimientoForm
      {...props}
      recibeInicial={datos?.nombreRecibe ?? recibeInicial}
      obsInicial={datos?.observaciones ?? ''}
      onCancel={onCancel}
      onConfirm={(d) => {
        // El teclado del campo de nombre taparía el recuadro y los botones de la firma.
        Keyboard.dismiss();
        setDatos(d);
        setFirmar(true);
      }}
    />
  );
}

function MovimientoForm(props: {
  title: string;
  message?: string;
  icon: IconName;
  recibeLabel: string;
  recibeInicial?: string;
  obsInicial?: string;
  onCancel: () => void;
  onConfirm: (datos: DatosEntrega) => void;
}) {
  const { title, message, icon, recibeLabel, recibeInicial, obsInicial, onCancel, onConfirm } = props;
  const [recibe, setRecibe] = useState(recibeInicial ?? '');
  const [obs, setObs] = useState(obsInicial ?? '');
  const [error, setError] = useState<string | null>(null);

  const confirmar = () => {
    if (!recibe.trim()) {
      setError('Escribe el nombre de quien recibe.');
      return;
    }
    onConfirm({ nombreRecibe: recibe.trim(), observaciones: obs.trim() || null });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
      <View style={styles.dialog}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={styles.dialogIcon}>
            <Ionicons name={icon} size={26} color={colors.gold} />
          </View>
          <Text style={[font.h2, { color: colors.text, flex: 1 }]}>{title}</Text>
        </View>
        {message ? <Text style={[font.body, { color: colors.textMuted }]}>{message}</Text> : null}
        <Field label={recibeLabel} required error={error}>
          <Input
            icon="person-outline"
            value={recibe}
            onChangeText={(v) => {
              setRecibe(v);
              if (error) setError(null);
            }}
            placeholder="Nombre completo"
            autoCapitalize="words"
            autoFocus={!recibeInicial}
          />
        </Field>
        <Field label="Observaciones">
          <Input icon="chatbubble-ellipses-outline" value={obs} onChangeText={setObs} placeholder="Opcional" multiline />
        </Field>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
          <Button title="Cancelar" variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
          <Button title="Continuar a firma" icon="create-outline" onPress={confirmar} style={{ flex: 1.4 }} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// ---------- Firma ----------
const pt = (n: number) => n.toFixed(1);

function FirmaPad({
  nombre,
  loading,
  cancelText = 'Cancelar',
  onCancel,
  onConfirm,
}: {
  nombre: string;
  loading?: boolean;
  cancelText?: string;
  onCancel: () => void;
  onConfirm: (pngBase64: string) => void;
}) {
  const [trazos, setTrazos] = useState<string[]>([]);
  const [actual, setActual] = useState('');
  const [capturando, setCapturando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Trazo en curso: objeto mutable que solo leen los manejadores táctiles.
  const [buffer] = useState(() => ({ d: '' }));
  const lienzoRef = useRef<ComponentRef<typeof View>>(null);

  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const { locationX, locationY } = e.nativeEvent;
        buffer.d = `M${pt(locationX)},${pt(locationY)}`;
        setActual(buffer.d);
        setError(null);
      },
      onPanResponderMove: (e) => {
        const { locationX, locationY } = e.nativeEvent;
        buffer.d += ` L${pt(locationX)},${pt(locationY)}`;
        setActual(buffer.d);
      },
      onPanResponderRelease: () => {
        const d = buffer.d;
        // Un toque sin movimiento se dibuja como un punto.
        if (d) setTrazos((t) => [...t, d.includes('L') ? d : `${d} l0.5,0.5`]);
        buffer.d = '';
        setActual('');
      },
    }),
  );

  const vacia = trazos.length === 0;

  const guardar = async () => {
    if (vacia) {
      setError('Quien recibe debe firmar en el recuadro.');
      return;
    }
    setCapturando(true);
    try {
      const base64 = await captureRef(lienzoRef as Parameters<typeof captureRef>[0], { format: 'png', quality: 1, result: 'base64' });
      onConfirm(base64);
    } catch {
      setError('No se pudo capturar la firma. Intenta de nuevo.');
    } finally {
      setCapturando(false);
    }
  };

  return (
    <View style={styles.backdrop}>
      <View style={[styles.dialog, { maxWidth: 820 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={styles.dialogIcon}>
            <Ionicons name="create-outline" size={26} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[font.h2, { color: colors.text }]}>Firma de recibido</Text>
            <Text style={[font.body, { color: colors.textMuted }]}>Pide a {nombre} que firme dentro del recuadro.</Text>
          </View>
        </View>

        <View style={styles.padWrap}>
          {/* Solo este View se captura como PNG: fondo blanco y trazos negros. */}
          <View ref={lienzoRef} collapsable={false} style={styles.pad} {...responder.panHandlers}>
            <Svg width="100%" height="100%" pointerEvents="none">
              {trazos.map((d, i) => (
                <Path key={i} d={d} stroke="#000000" strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              ))}
              {actual ? <Path d={actual} stroke="#000000" strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
            </Svg>
          </View>
          {/* Guía visual (no aparece en la imagen). */}
          <View pointerEvents="none" style={styles.guide}>
            <Text style={styles.guideX}>✕</Text>
            <View style={styles.guideLine} />
          </View>
          {vacia && !actual ? (
            <View pointerEvents="none" style={styles.placeholder}>
              <Text style={{ color: colors.textFaint, fontSize: 18, fontWeight: '700' }}>Firme aquí</Text>
            </View>
          ) : null}
        </View>
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, textAlign: 'center' }}>{nombre}</Text>
        {error ? <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 15 }}>{error}</Text> : null}

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
          <Button title={cancelText} variant="secondary" onPress={onCancel} disabled={loading} style={{ flex: 1 }} />
          <Button title="Borrar" variant="secondary" icon="refresh" onPress={() => setTrazos([])} disabled={vacia} style={{ flex: 1 }} />
          <Button title="Guardar firma" icon="checkmark-circle-outline" onPress={guardar} loading={loading || capturando} style={{ flex: 1.5 }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderLeftWidth: 6,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadow.card,
  },
  icon: { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  next: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: radius.md, backgroundColor: colors.goldSoft },
  backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  dialogIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  padWrap: { height: 280, borderRadius: radius.md, borderWidth: 2, borderColor: colors.borderStrong, overflow: 'hidden' },
  pad: { flex: 1, backgroundColor: '#FFFFFF' },
  guide: { position: 'absolute', left: 24, right: 24, bottom: 56, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  guideX: { color: colors.textFaint, fontSize: 22, fontWeight: '700' },
  guideLine: { flex: 1, height: 2, backgroundColor: colors.border, marginBottom: 6 },
  placeholder: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
