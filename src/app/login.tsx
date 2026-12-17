import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { guardiasApi, sucursalesApi } from '@/api/seguridadPalco';
import type { Guardia, Sucursal } from '@/api/types';
import { useLayout } from '@/components/layout';
import { useToast } from '@/components/Toast';
import { Avatar, Button, ErrorState, Field, Input } from '@/components/ui';
import { nombreCompleto, useSession } from '@/context/SessionContext';
import { useQuery } from '@/hooks/useQuery';
import { colors, font, radius, spacing } from '@/theme';

export default function LoginScreen() {
  const { iniciar } = useSession();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { isTablet } = useLayout();

  const guardias = useQuery(() => guardiasApi.listar());
  const sucursales = useQuery(() => sucursalesApi.listar());

  const [busqueda, setBusqueda] = useState('');
  const [guardia, setGuardia] = useState<Guardia | null>(null);
  const [sucursal, setSucursal] = useState<Sucursal | null>(null);
  const [nuevoOpen, setNuevoOpen] = useState(false);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const list = guardias.data ?? [];
    if (!q) return list;
    return list.filter((g) => `${nombreCompleto(g)} ${g.noEmpleado ?? ''}`.toLowerCase().includes(q));
  }, [guardias.data, busqueda]);

  const puedeIniciar = !!guardia && !!sucursal;

  const onIniciar = async () => {
    if (!guardia || !sucursal) return;
    await iniciar(guardia, sucursal);
    toast(`Turno iniciado · ${sucursal.nombreSucursal}`);
  };

  const brand = (
    <LinearGradient colors={[colors.brand, colors.brandDeep]} style={[styles.brand, isTablet ? styles.brandTablet : { paddingTop: insets.top + 28 }]}>
      <Image source={require('../../assets/logo.png')} style={{ width: isTablet ? 150 : 96, height: isTablet ? 150 : 96 }} />
      <View style={{ alignItems: isTablet ? 'flex-start' : 'center', gap: 6 }}>
        <Text style={[font.overline, { color: colors.goldFill }]}>Ocaso · Seguridad Palco</Text>
        <Text style={[isTablet ? font.h1 : font.h2, { color: colors.onBrand, fontSize: isTablet ? 36 : 24, textAlign: isTablet ? 'left' : 'center' }]}>
          Control de acceso{'\n'}y bitácoras
        </Text>
        {isTablet && (
          <Text style={[font.body, { color: colors.onBrandMuted, maxWidth: 360, lineHeight: 24, marginTop: 6 }]}>
            Registro de visitantes, paquetería, entradas y salidas de empleados y pases de salida en un solo lugar.
          </Text>
        )}
      </View>
      {isTablet && (
        <View style={{ gap: 14, marginTop: 'auto' }}>
          {[
            ['people-outline', 'Registro de visitantes'],
            ['cube-outline', 'Paquetería'],
            ['finger-print-outline', 'Bitácora de empleados'],
            ['exit-outline', 'Pases de salida'],
          ].map(([icon, label]) => (
            <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={styles.featureIcon}>
                <Ionicons name={icon as any} size={19} color={colors.goldFill} />
              </View>
              <Text style={{ color: colors.onBrand, fontWeight: '700', fontSize: 16 }}>{label}</Text>
            </View>
          ))}
        </View>
      )}
    </LinearGradient>
  );

  const form = (
    <ScrollView
      contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 32, paddingTop: isTablet ? insets.top + 40 : 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[font.h2, { color: colors.text }]}>Iniciar turno</Text>
          <Text style={[font.body, { color: colors.textMuted }]}>Selecciona tu nombre y la sucursal donde estás de guardia.</Text>
        </View>
        <Pressable onPress={() => router.push('/ajustes')} hitSlop={10} style={styles.gear}>
          <Ionicons name="settings-outline" size={22} color={colors.text} />
        </Pressable>
      </View>

      {/* Paso 1 - Guardia */}
      <View style={styles.stepHeader}>
        <View style={[styles.stepNum, guardia && styles.stepDone]}>
          {guardia ? <Ionicons name="checkmark" size={14} color={colors.onGold} /> : <Text style={styles.stepNumText}>1</Text>}
        </View>
        <Text style={[font.h3, { color: colors.text, flex: 1 }]}>¿Quién eres?</Text>
        <Pressable onPress={() => setNuevoOpen(true)} hitSlop={8}>
          <Text style={{ color: colors.gold, fontWeight: '800', fontSize: 16 }}>+ Nuevo guardia</Text>
        </Pressable>
      </View>

      <Input icon="search" placeholder="Buscar por nombre o número de empleado" value={busqueda} onChangeText={setBusqueda} autoCorrect={false} />

      <View style={styles.listBox}>
        {guardias.loading ? (
          <ActivityIndicator color={colors.brand} style={{ padding: 28 }} />
        ) : guardias.error ? (
          <ErrorState message={guardias.error} onRetry={guardias.reload} />
        ) : filtrados.length === 0 ? (
          <Text style={{ color: colors.textMuted, padding: 20, textAlign: 'center' }}>No se encontraron guardias.</Text>
        ) : (
          <ScrollView style={{ maxHeight: 280 }} nestedScrollEnabled>
            {filtrados.map((g) => {
              const active = guardia?.id === g.id;
              return (
                <Pressable key={g.id} onPress={() => setGuardia(g)} style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && { opacity: 0.85 }]}>
                  <Avatar name={nombreCompleto(g)} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17 }}>{nombreCompleto(g)}</Text>
                    <Text style={{ color: colors.textFaint, fontSize: 14, fontWeight: '600', marginTop: 2 }}>
                      {g.noEmpleado ? `No. empleado ${g.noEmpleado}` : 'Sin número de empleado'}
                    </Text>
                  </View>
                  <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={26} color={active ? colors.brand : colors.borderStrong} />
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* Paso 2 - Sucursal */}
      <View style={styles.stepHeader}>
        <View style={[styles.stepNum, sucursal && styles.stepDone]}>
          {sucursal ? <Ionicons name="checkmark" size={14} color={colors.onGold} /> : <Text style={styles.stepNumText}>2</Text>}
        </View>
        <Text style={[font.h3, { color: colors.text }]}>Sucursal</Text>
      </View>

      {sucursales.loading ? (
        <ActivityIndicator color={colors.brand} style={{ padding: 16 }} />
      ) : sucursales.error ? (
        <ErrorState message={sucursales.error} onRetry={sucursales.reload} />
      ) : (
        <View style={styles.sucGrid}>
          {(sucursales.data ?? []).map((s) => {
            const active = sucursal?.id === s.id;
            return (
              <Pressable key={s.id} onPress={() => setSucursal(s)} style={({ pressed }) => [styles.sucItem, active && styles.sucActive, pressed && { opacity: 0.85 }]}>
                <Ionicons name="business" size={20} color={active ? colors.brand : colors.textFaint} />
                <Text style={{ color: active ? colors.brand : colors.text, fontWeight: '800', fontSize: 16, flexShrink: 1 }} numberOfLines={2}>
                  {s.nombreSucursal}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <Button title="Iniciar turno" icon="shield-checkmark" size="lg" full disabled={!puedeIniciar} onPress={onIniciar} style={{ marginTop: spacing.lg }} />
    </ScrollView>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, flexDirection: isTablet ? 'row' : 'column' }}>
      {brand}
      <View style={{ flex: 1 }}>{form}</View>
      <NuevoGuardiaModal
        visible={nuevoOpen}
        onClose={() => setNuevoOpen(false)}
        onCreated={async (nombre) => {
          setNuevoOpen(false);
          toast('Guardia registrado correctamente');
          await guardias.reload();
          setBusqueda(nombre);
        }}
      />
    </View>
  );
}

function NuevoGuardiaModal({ visible, onClose, onCreated }: { visible: boolean; onClose: () => void; onCreated: (nombre: string) => void }) {
  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [noEmpleado, setNoEmpleado] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async () => {
    if (!nombre.trim() || !apellidos.trim()) {
      setError('Nombre y apellidos son obligatorios.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await guardiasApi.crear({ nombre: nombre.trim(), apellidos: apellidos.trim(), noEmpleado: noEmpleado.trim() || null });
      const n = nombre.trim();
      setNombre('');
      setApellidos('');
      setNoEmpleado('');
      onCreated(n);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <View style={styles.modal}>
          <Text style={[font.h2, { color: colors.text }]}>Nuevo guardia</Text>
          <Field label="Nombre" required>
            <Input value={nombre} onChangeText={setNombre} placeholder="Ej. Juan Carlos" autoCapitalize="words" />
          </Field>
          <Field label="Apellidos" required>
            <Input value={apellidos} onChangeText={setApellidos} placeholder="Ej. Pérez López" autoCapitalize="words" />
          </Field>
          <Field label="Número de empleado">
            <Input value={noEmpleado} onChangeText={setNoEmpleado} placeholder="Opcional" />
          </Field>
          {error && <Text style={{ color: colors.danger }}>{error}</Text>}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
            <Button title="Cancelar" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button title="Guardar" icon="save-outline" onPress={guardar} loading={saving} style={{ flex: 1 }} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  brand: { padding: spacing.xl, gap: spacing.lg, alignItems: 'center' },
  brandTablet: { width: '40%', maxWidth: 460, padding: 48, paddingTop: 72, alignItems: 'flex-start', borderRightWidth: 1, borderRightColor: colors.border },
  featureIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255, 193, 7, 0.2)', alignItems: 'center', justifyContent: 'center' },
  form: { padding: spacing.xl, gap: spacing.lg, width: '100%', maxWidth: 640, alignSelf: 'center' },
  gear: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderStrong },
  stepHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: spacing.sm },
  stepNum: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  stepDone: { backgroundColor: colors.goldFill },
  stepNumText: { color: colors.gold, fontWeight: '900', fontSize: 15 },
  listBox: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.borderStrong, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowActive: { backgroundColor: colors.brandSoft, borderLeftWidth: 5, borderLeftColor: colors.brand },
  sucGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  sucItem: {
    flexGrow: 1,
    flexBasis: 180,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  sucActive: { borderColor: colors.brand, borderWidth: 2.5, backgroundColor: colors.brandSoft },
  backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: { width: '100%', maxWidth: 480, backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, gap: spacing.lg, borderWidth: 1, borderColor: colors.borderStrong },
});
