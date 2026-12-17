import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Keyboard, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '@/api/client';
import { empleadosApi } from '@/api/seguridadPalco';
import type { EmpleadoChecador, RegistrarMovimientoEmpleado } from '@/api/types';
import { ElegirEmpleadoModal, EscanerQR, RegistrarMovimientoModal, type Movimiento, type UltimoMovimiento } from '@/components/empleados';
import { AppHeader, MAX_WIDTH, useLayout } from '@/components/layout';
import { Button, Input } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { useQuery } from '@/hooks/useQuery';
import { colors, radius, spacing } from '@/theme';
import { formatHora, leerChecador, temperaturaAleatoria, toTimeSpan } from '@/utils/checador';
import { toDateParam } from '@/utils/date';

type Paso =
  | { k: 'escanear' }
  | { k: 'buscando'; pin: string }
  | { k: 'elegir'; pin: string; empleados: EmpleadoChecador[] }
  | { k: 'registrar'; pin: string; empleado: EmpleadoChecador; temperatura: number };

type Aviso =
  | { id: number; tone: 'pending' | 'success'; title: string; text?: string }
  | { id: number; tone: 'error'; title: string; text?: string; reintento?: RegistrarMovimientoEmpleado };

type NuevoAviso = Aviso extends infer A ? (A extends Aviso ? Omit<A, 'id'> : never) : never;

// Empleados ya consultados (por número de checador). Vive mientras la app está abierta:
// al registrar la salida de alguien que ya entró, sus datos salen al instante sin ir al servidor.
const cacheEmpleados = new Map<string, EmpleadoChecador[]>();

const vibrar = (ok: boolean) => {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
};

const mismoNombre = (a?: string | null, b?: string | null) => (a ?? '').trim().toUpperCase() === (b ?? '').trim().toUpperCase();
const etiqueta = (m: string) => (m === 'SALIDA' ? 'Salida' : 'Entrada');

export default function BitacoraEmpleadosScreen() {
  const { session, nombreGuardia } = useRequiredSession();
  const { isTablet, gutter } = useLayout();
  // Alto real del área bajo el encabezado: en tablet la cámara ocupa todo ese alto.
  const insets = useSafeAreaInsets();
  const [areaAlto, setAreaAlto] = useState(0);
  const altoCamara = isTablet && areaAlto ? Math.max(300, Math.min(560, areaAlto - insets.bottom - spacing.xl * 2)) : 380;

  const [paso, setPaso] = useState<Paso>({ k: 'escanear' });
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [manual, setManual] = useState('');
  const [enFoco, setEnFoco] = useState(true);
  const avisoId = useRef(0);
  // Movimientos registrados en esta tablet (por nombre): cubren el tiempo en que la bitácora de fondo aún no se actualiza.
  const [recientes, setRecientes] = useState<Record<string, UltimoMovimiento>>({});

  // Bitácora de hoy, solo para mostrar el último movimiento del empleado. Se carga en segundo plano.
  const hoy = useQuery(() => empleadosApi.bitacora(toDateParam(new Date())));

  // La cámara solo debe estar montada mientras la pantalla está visible.
  useFocusEffect(
    useCallback(() => {
      setEnFoco(true);
      hoy.silentReload();
      return () => setEnFoco(false);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const mostrar = (a: NuevoAviso) => {
    const id = ++avisoId.current;
    setAviso({ ...a, id } as Aviso);
    return id;
  };

  const fallo = (title: string, text?: string) => {
    vibrar(false);
    mostrar({ tone: 'error', title, text });
    setPaso({ k: 'escanear' });
  };

  const abrir = (pin: string, empleados: EmpleadoChecador[]) => {
    Keyboard.dismiss();
    vibrar(true);
    setManual('');
    if (empleados.length === 1) setPaso({ k: 'registrar', pin, empleado: empleados[0], temperatura: temperaturaAleatoria() });
    else setPaso({ k: 'elegir', pin, empleados });
  };

  const leer = async (raw: string) => {
    if (paso.k !== 'escanear') return;
    const r = leerChecador(raw);
    if (!r.ok) return fallo('Código no válido', r.error);

    const enCache = cacheEmpleados.get(r.pin);
    if (enCache) return abrir(r.pin, enCache);

    setPaso({ k: 'buscando', pin: r.pin });
    try {
      const res = await empleadosApi.buscarPorChecador(r.pin);
      const empleados = res.empleados ?? [];
      if (empleados.length === 0) return fallo('Empleado no encontrado', `No hay ningún empleado con el checador ${r.pin}.`);
      cacheEmpleados.set(r.pin, empleados);
      abrir(r.pin, empleados);
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 404) fallo('Empleado no encontrado', `No hay ningún empleado con el checador ${r.pin}. Verifica con RH.`);
      else fallo('No se pudo consultar', e.message);
    }
  };

  // Se envía en segundo plano: el lector queda libre de inmediato para el siguiente empleado.
  const enviar = (dto: RegistrarMovimientoEmpleado) => {
    const nombre = dto.nombreEmpleado;
    const id = mostrar({ tone: 'pending', title: nombre, text: `Registrando ${etiqueta(dto.entradaSalida).toLowerCase()}…` });
    empleadosApi
      .registrarMovimiento(dto)
      .then(() => {
        setAviso((a) =>
          a && a.id === id ? { id, tone: 'success', title: nombre, text: `${etiqueta(dto.entradaSalida)} registrada · ${formatHora(dto.hora)}` } : a,
        );
        hoy.silentReload();
      })
      .catch((e: any) => {
        // Un error siempre se muestra, aunque ya se esté atendiendo a otro empleado.
        vibrar(false);
        mostrar({ tone: 'error', title: `No se registró la ${etiqueta(dto.entradaSalida).toLowerCase()} de ${nombre}`, text: e.message, reintento: dto });
      });
  };

  const registrar = (mov: Movimiento) => {
    if (paso.k !== 'registrar') return;
    const ahora = new Date();
    vibrar(true);
    setPaso({ k: 'escanear' });
    const clave = (paso.empleado.nombreEmpleado ?? '').trim().toUpperCase();
    setRecientes((r) => ({ ...r, [clave]: { entradaSalida: mov, hora: toTimeSpan(ahora) } }));
    enviar({
      idGuardia: session.guardia.id,
      fecha: toDateParam(ahora),
      hora: toTimeSpan(ahora),
      nombreEmpleado: (paso.empleado.nombreEmpleado ?? '').trim(),
      entradaSalida: mov,
      temperatura: paso.temperatura,
    });
  };

  // El más reciente entre la bitácora del servidor y lo registrado en esta tablet ("HH:mm:ss" se compara como texto).
  let ultimoMovimiento: UltimoMovimiento | null = null;
  if (paso.k === 'registrar') {
    const servidor = (hoy.data ?? []).find((r) => mismoNombre(r.nombreEmpleado, paso.empleado.nombreEmpleado)) ?? null;
    const local = recientes[(paso.empleado.nombreEmpleado ?? '').trim().toUpperCase()] ?? null;
    ultimoMovimiento = !servidor ? local : !local ? servidor : (local.hora ?? '') > (servidor.hora ?? '') ? local : servidor;
  }

  const tonos = {
    pending: { color: colors.info, bg: colors.infoSoft, icon: 'cloud-upload-outline' as const },
    success: { color: colors.success, bg: colors.successSoft, icon: 'checkmark-circle' as const },
    error: { color: colors.danger, bg: colors.dangerSoft, icon: 'alert-circle' as const },
  };

  const estado =
    paso.k === 'buscando' ? (
      <View style={[styles.aviso, { borderColor: colors.info, backgroundColor: colors.infoSoft }]}>
        <Ionicons name="search" size={30} color={colors.info} />
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18 }}>Buscando checador {paso.pin}…</Text>
      </View>
    ) : aviso ? (
      <View style={[styles.aviso, { borderColor: tonos[aviso.tone].color, backgroundColor: tonos[aviso.tone].bg }]}>
        <Ionicons name={tonos[aviso.tone].icon} size={34} color={tonos[aviso.tone].color} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: 18 }} numberOfLines={2}>
            {aviso.title}
          </Text>
          {aviso.text ? <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 16 }}>{aviso.text}</Text> : null}
          {aviso.tone === 'error' && aviso.reintento ? (
            <Button title="Reintentar" icon="refresh" size="sm" onPress={() => aviso.reintento && enviar(aviso.reintento)} style={{ marginTop: spacing.sm }} />
          ) : null}
        </View>
      </View>
    ) : (
      <View style={[styles.aviso, { borderColor: colors.borderStrong, backgroundColor: colors.surface }]}>
        <Ionicons name="qr-code-outline" size={30} color={colors.gold} />
        <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 16, flex: 1 }}>
          Escanea el QR del gafete. Aquí verás la confirmación de cada registro.
        </Text>
      </View>
    );

  const manualBox = (
    <View style={styles.manualBox}>
      <Text style={{ color: colors.textMuted, fontWeight: '800', fontSize: 14 }}>¿NO LEE EL QR? CAPTURA EL NÚMERO DE CHECADOR</Text>
      <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Input
            icon="keypad-outline"
            value={manual}
            onChangeText={(v) => setManual(v.replace(/\s/g, ''))}
            placeholder="Ej. 511543"
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => manual.trim() && leer(manual)}
          />
        </View>
        <Button title="Buscar" icon="search" onPress={() => leer(manual)} disabled={!manual.trim() || paso.k !== 'escanear'} />
      </View>
    </View>
  );

  const camara = enFoco ? (
    <EscanerQR activo={paso.k === 'escanear'} onLeido={leer} alto={altoCamara} />
  ) : (
    <View style={[styles.camPlaceholder, { height: altoCamara }]} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title="Bitácora de empleados" subtitle={`${session.sucursal.nombreSucursal} · ${nombreGuardia}`} />

      <ScrollView
        onLayout={(e) => setAreaAlto(e.nativeEvent.layout.height)}
        contentContainerStyle={{ paddingVertical: spacing.xl, paddingHorizontal: gutter }}
        keyboardShouldPersistTaps="handled"
      >
        {isTablet ? (
          <View style={styles.split}>
            <View style={{ flex: 1.25 }}>{camara}</View>
            <View style={{ flex: 1, gap: spacing.lg }}>
              {estado}
              {manualBox}
            </View>
          </View>
        ) : (
          <View style={{ gap: spacing.lg }}>
            {camara}
            {estado}
            {manualBox}
          </View>
        )}
      </ScrollView>

      <ElegirEmpleadoModal
        visible={paso.k === 'elegir'}
        pin={paso.k === 'elegir' ? paso.pin : ''}
        empleados={paso.k === 'elegir' ? paso.empleados : []}
        onCancel={() => setPaso({ k: 'escanear' })}
        onElegir={(e) => paso.k === 'elegir' && setPaso({ k: 'registrar', pin: paso.pin, empleado: e, temperatura: temperaturaAleatoria() })}
      />
      <RegistrarMovimientoModal
        visible={paso.k === 'registrar'}
        empleado={paso.k === 'registrar' ? paso.empleado : null}
        pin={paso.k === 'registrar' ? paso.pin : ''}
        temperatura={paso.k === 'registrar' ? paso.temperatura : 0}
        ultimo={ultimoMovimiento}
        onCancel={() => setPaso({ k: 'escanear' })}
        onConfirm={registrar}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: 'row', gap: spacing.xl, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', alignItems: 'flex-start' },
  camPlaceholder: { borderRadius: radius.lg, backgroundColor: colors.brand },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: radius.lg, borderWidth: 2, minHeight: 96 },
  manualBox: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderStrong },
});
