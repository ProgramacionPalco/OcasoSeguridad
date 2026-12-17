import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions, type BarcodeScanningResult, type CameraType } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { EmpleadoChecador } from '@/api/types';
import { colors, font, radius, spacing } from '@/theme';
import { formatHora } from '@/utils/checador';
import { Avatar, Badge, Button } from './ui';

export type Movimiento = 'ENTRADA' | 'SALIDA';
export type UltimoMovimiento = { entradaSalida?: string | null; hora?: string | null };

const CAMARA_KEY = 'ocaso.camara';

// ---------- Lector de QR ----------
export function EscanerQR({ activo, onLeido, alto = 380 }: { activo: boolean; onLeido: (data: string) => void; alto?: number }) {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  // Evita leer el mismo QR varias veces seguidas (la cámara dispara muchos eventos por segundo).
  const ultimo = useRef({ data: '', t: 0 });

  useEffect(() => {
    AsyncStorage.getItem(CAMARA_KEY)
      .then((v) => {
        if (v === 'front' || v === 'back') setFacing(v);
      })
      .catch(() => {});
  }, []);

  const cambiarCamara = () => {
    const next: CameraType = facing === 'back' ? 'front' : 'back';
    setFacing(next);
    AsyncStorage.setItem(CAMARA_KEY, next).catch(() => {});
  };

  const onScan = (r: BarcodeScanningResult) => {
    const now = Date.now();
    if (r.data === ultimo.current.data && now - ultimo.current.t < 3000) return;
    ultimo.current = { data: r.data, t: now };
    onLeido(r.data);
  };

  if (!permiso) {
    return <View style={[[styles.camBox, { height: alto }], styles.camCenter]} />;
  }

  if (!permiso.granted) {
    return (
      <View style={[[styles.camBox, { height: alto }], styles.camCenter, { gap: spacing.md, padding: spacing.xl }]}>
        <Ionicons name="camera-outline" size={44} color={colors.goldFill} />
        <Text style={{ color: colors.onBrand, fontSize: 18, fontWeight: '800', textAlign: 'center' }}>Se necesita la cámara</Text>
        <Text style={{ color: colors.onBrandMuted, fontSize: 15, fontWeight: '600', textAlign: 'center' }}>
          Para leer el QR del gafete, permite el acceso a la cámara.
        </Text>
        <Button title={permiso.canAskAgain ? 'Permitir cámara' : 'Actívala en Ajustes de Android'} icon="camera" onPress={pedirPermiso} disabled={!permiso.canAskAgain} style={{ alignSelf: 'center' }} />
      </View>
    );
  }

  return (
    <View style={[styles.camBox, { height: alto }]}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing={facing}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={activo ? onScan : undefined}
      />
      <View pointerEvents="none" style={styles.overlay}>
        <View style={{ width: Math.min(260, alto * 0.62), height: Math.min(260, alto * 0.62) }}>
          <View style={[styles.corner, { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5 }]} />
          <View style={[styles.corner, { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5 }]} />
          <View style={[styles.corner, { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5 }]} />
          <View style={[styles.corner, { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5 }]} />
        </View>
      </View>
      <View pointerEvents="none" style={styles.camLabel}>
        <Ionicons name={activo ? 'qr-code-outline' : 'pause-circle-outline'} size={20} color={colors.onBrand} />
        <Text style={{ color: colors.onBrand, fontSize: 16, fontWeight: '800' }}>
          {activo ? 'Acerca el QR del gafete al recuadro' : 'Procesando…'}
        </Text>
      </View>
      <Pressable onPress={cambiarCamara} hitSlop={8} style={({ pressed }) => [styles.flip, pressed && { opacity: 0.8 }]}>
        <Ionicons name="camera-reverse-outline" size={24} color={colors.onBrand} />
        <Text style={{ color: colors.onBrand, fontWeight: '800', fontSize: 14 }}>{facing === 'back' ? 'Trasera' : 'Frontal'}</Text>
      </Pressable>
    </View>
  );
}

// ---------- Elegir empleado cuando hay varios con el mismo checador ----------
export function ElegirEmpleadoModal({
  visible,
  pin,
  empleados,
  onCancel,
  onElegir,
}: {
  visible: boolean;
  pin: string;
  empleados: EmpleadoChecador[];
  onCancel: () => void;
  onElegir: (e: EmpleadoChecador) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { maxHeight: '92%' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.dialogIcon, { backgroundColor: colors.warningSoft }]}>
              <Ionicons name="people" size={26} color={colors.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[font.h2, { color: colors.text }]}>¿Qué empleado es?</Text>
              <Text style={[font.body, { color: colors.textMuted }]}>
                Hay {empleados.length} empleados con el checador <Text style={{ fontWeight: '900', color: colors.text }}>{pin}</Text>. Pregunta su nombre y selecciónalo.
              </Text>
            </View>
          </View>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: spacing.md }}>
            {empleados.map((e) => (
              <Pressable key={e.id} onPress={() => onElegir(e)} style={({ pressed }) => [styles.empRow, pressed && { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
                <Avatar name={e.nombreEmpleado} size={48} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18 }}>{e.nombreEmpleado || 'Sin nombre'}</Text>
                  <Text style={{ color: colors.textMuted, fontWeight: '600', fontSize: 15 }}>
                    {[e.puesto, e.numEmpleado ? `No. empleado ${e.numEmpleado}` : null].filter(Boolean).join(' · ') || '—'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color={colors.text} />
              </Pressable>
            ))}
          </ScrollView>
          <Button title="Cancelar" variant="secondary" onPress={onCancel} full />
        </View>
      </View>
    </Modal>
  );
}

// ---------- Registrar entrada / salida ----------
export function RegistrarMovimientoModal({
  visible,
  empleado,
  pin,
  temperatura,
  ultimo,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  empleado: EmpleadoChecador | null;
  pin: string;
  temperatura: number;
  ultimo?: UltimoMovimiento | null;
  onCancel: () => void;
  onConfirm: (m: Movimiento) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      {visible && empleado ? (
        <RegistrarForm empleado={empleado} pin={pin} temperatura={temperatura} ultimo={ultimo} onCancel={onCancel} onConfirm={onConfirm} />
      ) : null}
    </Modal>
  );
}

// Un solo toque: el guardia elige ENTRADA o SALIDA y se registra de inmediato (no hay valor por defecto).
// Protecciones contra registros dobles:
//  - Los botones se activan medio segundo después de abrir (evita toques "fantasma" o un Enter del teclado).
//  - Si ya tiene el mismo movimiento hace menos de 10 min, se pide un segundo toque para confirmar.
const ESPERA_MS = 500;
const DUPLICADO_MIN = 10;

function minutosDesde(hora?: string | null) {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(hora ?? '');
  if (!m) return Infinity;
  const d = new Date();
  d.setHours(+m[1], +m[2], +(m[3] ?? 0), 0);
  return (Date.now() - d.getTime()) / 60000;
}

function RegistrarForm({
  empleado: e,
  pin,
  temperatura,
  ultimo,
  onCancel,
  onConfirm,
}: Omit<Parameters<typeof RegistrarMovimientoModal>[0], 'visible' | 'empleado'> & { empleado: EmpleadoChecador }) {
  const [armado, setArmado] = useState(false);
  const [confirmar, setConfirmar] = useState<Movimiento | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setArmado(true), ESPERA_MS);
    return () => clearTimeout(t);
  }, []);

  const ultimoMov: Movimiento | null = ultimo ? ((ultimo.entradaSalida ?? '').toUpperCase() === 'SALIDA' ? 'SALIDA' : 'ENTRADA') : null;
  const reciente = ultimo ? minutosDesde(ultimo.hora) < DUPLICADO_MIN : false;

  const tocar = (mov: Movimiento) => {
    if (!armado) return;
    if (reciente && ultimoMov === mov && confirmar !== mov) {
      setConfirmar(mov);
      return;
    }
    onConfirm(mov);
  };

  return (
    <View style={styles.backdrop}>
      <View style={[styles.dialog, { maxWidth: 640 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar name={e.nombreEmpleado} size={64} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[font.h2, { color: colors.text }]}>{e.nombreEmpleado || 'Sin nombre'}</Text>
            <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 15 }}>{e.puesto || 'Puesto no registrado'}</Text>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
              <Badge icon="qr-code-outline" label={`Checador ${pin}`} />
              {e.numEmpleado ? <Badge icon="id-card-outline" label={`No. empleado ${e.numEmpleado}`} /> : null}
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={[styles.infoBox, { flex: 1 }]}>
            <Ionicons name="thermometer-outline" size={28} color={colors.success} />
            <View>
              <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 14 }}>TEMPERATURA</Text>
              <Text style={{ color: colors.text, fontWeight: '900', fontSize: 26 }}>{temperatura.toFixed(1)} °C</Text>
            </View>
          </View>
          <View style={[styles.infoBox, { flex: 1.3 }]}>
            <Ionicons name="time-outline" size={28} color={colors.textFaint} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 14 }}>ÚLTIMO MOVIMIENTO HOY</Text>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18 }} numberOfLines={1}>
                {ultimoMov ? `${ultimoMov === 'SALIDA' ? 'Salida' : 'Entrada'} · ${formatHora(ultimo?.hora)}` : 'Sin registros hoy'}
              </Text>
            </View>
          </View>
        </View>

        {confirmar ? (
          <View style={styles.warn}>
            <Ionicons name="warning" size={26} color={colors.warning} />
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, flex: 1 }}>
              Ya tiene {confirmar === 'ENTRADA' ? 'ENTRADA' : 'SALIDA'} registrada a las {formatHora(ultimo?.hora)}. Toca {confirmar} otra vez solo si
              es correcto registrarla de nuevo.
            </Text>
          </View>
        ) : null}

        <View>
          <Text style={{ color: colors.textMuted, fontWeight: '800', fontSize: 15, marginBottom: spacing.sm }}>TOCA ENTRADA O SALIDA PARA REGISTRAR</Text>
          <View style={{ flexDirection: 'row', gap: spacing.md, opacity: armado ? 1 : 0.6 }}>
            <MovButton tipo="ENTRADA" onPress={() => tocar('ENTRADA')} />
            <MovButton tipo="SALIDA" onPress={() => tocar('SALIDA')} />
          </View>
        </View>

        <Button title="Cancelar" variant="secondary" size="lg" onPress={onCancel} full />
      </View>
    </View>
  );
}

function MovButton({ tipo, onPress }: { tipo: Movimiento; onPress: () => void }) {
  const entrada = tipo === 'ENTRADA';
  const tone = entrada ? colors.success : colors.danger;
  return (
    <Pressable
      onPress={onPress}
      focusable={false}
      style={({ pressed }) => [styles.movBtn, { borderColor: tone, backgroundColor: tone }, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}
    >
      <Ionicons name={entrada ? 'enter-outline' : 'exit-outline'} size={40} color={colors.onAccent} />
      <Text style={{ color: colors.onAccent, fontWeight: '900', fontSize: 26 }}>{entrada ? 'ENTRADA' : 'SALIDA'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  camBox: { height: 380, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.brand },
  camCenter: { alignItems: 'center', justifyContent: 'center' },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: 44, height: 44, borderColor: colors.goldFill, borderRadius: 6 },
  camLabel: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: 'rgba(15, 26, 48, 0.85)',
  },
  flip: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(15, 26, 48, 0.85)',
  },
  backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  dialogIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  empRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  infoBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.md, backgroundColor: colors.bg, borderWidth: 1.5, borderColor: colors.border },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.md, backgroundColor: colors.warningSoft, borderWidth: 2, borderColor: colors.warning },
  movBtn: { flex: 1, height: 120, borderRadius: radius.lg, borderWidth: 3, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
