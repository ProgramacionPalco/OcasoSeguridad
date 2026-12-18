import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { paqueteriaApi } from '@/api/seguridadPalco';
import type { TipoEntrega } from '@/api/types';
import { useConfirm } from '@/components/Confirm';
import { AppHeader, Container, IconButton, useLayout } from '@/components/layout';
import { PROVEEDORES } from '@/components/paqueteria';
import { useToast } from '@/components/Toast';
import { Button, Card, Field, InfoItem, Input, SectionTitle, SwitchRow } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { colors, font, radius, spacing } from '@/theme';
import { formatLongDate, formatTime } from '@/utils/date';

type Errores = Partial<Record<'proveedor' | 'destinatario' | 'inspeccionadoPor', string>>;

const OPCIONES_ENTREGA: { value: TipoEntrega; title: string; description: string; icon: 'person-outline' | 'business-outline' }[] = [
  { value: 'Directa', title: 'Entrega directa', description: 'El guardia entrega el paquete al destinatario.', icon: 'person-outline' },
  { value: 'Recepcion', title: 'Vía recepción', description: 'Se deja en recepción; la recepcionista firma de recibido en el sistema web.', icon: 'business-outline' },
];

export default function NuevoPaqueteScreen() {
  const { session, nombreGuardia } = useRequiredSession();
  const toast = useToast();
  const confirm = useConfirm();
  const insets = useSafeAreaInsets();
  const { isWide } = useLayout();

  const [proveedor, setProveedor] = useState('');
  const [repartidor, setRepartidor] = useState('');
  const [destinatario, setDestinatario] = useState('');
  const [tipoEntrega, setTipoEntrega] = useState<TipoEntrega>('Directa');
  const [inspeccionado, setInspeccionado] = useState(false);
  const [inspeccionadoPor, setInspeccionadoPor] = useState(nombreGuardia);
  const [comentarios, setComentarios] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [now] = useState(() => new Date());

  const tieneDatos = !!(proveedor.trim() || repartidor.trim() || destinatario.trim() || comentarios.trim());

  const limpiarError = (k: keyof Errores) => errores[k] && setErrores((e) => ({ ...e, [k]: undefined }));

  const validar = () => {
    const e: Errores = {};
    if (!proveedor.trim()) e.proveedor = 'Indica la paquetería o proveedor.';
    if (!destinatario.trim()) e.destinatario = 'Indica para quién es el paquete.';
    if (inspeccionado && !inspeccionadoPor.trim()) e.inspeccionadoPor = 'Indica quién inspeccionó el paquete.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const enviar = async () => {
    if (!validar()) {
      toast('Revisa los campos marcados.', 'error');
      return;
    }
    setEnviando(true);
    try {
      const r = await paqueteriaApi.crear({
        proveedor: proveedor.trim(),
        nombrePersonaEntrega: repartidor.trim() || null,
        destinatario: destinatario.trim(),
        tipoEntrega,
        inspeccionado,
        inspeccionadoPor: inspeccionado ? inspeccionadoPor.trim() : null,
        comentarios: comentarios.trim() || null,
        idGuardia: session.guardia.id,
        idSucursal: session.sucursal.id,
        usuarioRegistro: nombreGuardia,
      });
      toast(r.mensaje || 'Paquete registrado correctamente.');
      router.replace({ pathname: '/paqueteria/[id]', params: { id: String(r.id), nuevo: '1' } });
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setEnviando(false);
    }
  };

  const salir = async () => {
    if (tieneDatos) {
      const ok = await confirm({
        title: '¿Descartar registro?',
        message: 'Los datos capturados del paquete se perderán.',
        confirmText: 'Descartar',
        tone: 'danger',
        icon: 'trash-outline',
      });
      if (!ok) return;
    }
    router.back();
  };

  const datosPaquete = (
    <Card style={{ borderColor: colors.gold, borderWidth: 2 }}>
      <SectionTitle title="Datos del paquete" icon="cube-outline" />
      <View style={{ gap: spacing.lg }}>
        <Field label="Paquetería / proveedor" required error={errores.proveedor}>
          <Input
            icon="car-outline"
            value={proveedor}
            onChangeText={(v) => {
              setProveedor(v);
              limpiarError('proveedor');
            }}
            placeholder="Ej. DHL, Estafeta, nombre del proveedor"
            autoCapitalize="words"
          />
        </Field>
        <View style={styles.chips}>
          {PROVEEDORES.map((p) => {
            const active = proveedor.trim().toLowerCase() === p.toLowerCase();
            return (
              <Pressable
                key={p}
                onPress={() => {
                  setProveedor(p);
                  limpiarError('proveedor');
                }}
                style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && { opacity: 0.8 }]}
              >
                <Text style={[styles.chipText, active && { color: colors.gold }]}>{p}</Text>
              </Pressable>
            );
          })}
        </View>

        <Field label="Nombre de quien entrega" hint="Repartidor o persona que trae el paquete.">
          <Input icon="person-outline" value={repartidor} onChangeText={setRepartidor} placeholder="Opcional" autoCapitalize="words" />
        </Field>

        <Field label="Destinatario" required error={errores.destinatario}>
          <Input
            icon="person-circle-outline"
            value={destinatario}
            onChangeText={(v) => {
              setDestinatario(v);
              limpiarError('destinatario');
            }}
            placeholder="Persona o área a quien va dirigido"
            autoCapitalize="words"
          />
        </Field>

        <Field label="Comentarios">
          <Input
            icon="chatbubble-ellipses-outline"
            value={comentarios}
            onChangeText={setComentarios}
            placeholder="Número de guía, número de bultos, estado del empaque, etc."
            multiline
          />
        </Field>
      </View>
    </Card>
  );

  const entregaInspeccion = (
    <>
      <Card>
        <SectionTitle title="¿Cómo se entregará?" icon="git-branch-outline" />
        <View style={{ gap: spacing.md }}>
          {OPCIONES_ENTREGA.map((o) => {
            const active = tipoEntrega === o.value;
            return (
              <Pressable
                key={o.value}
                onPress={() => setTipoEntrega(o.value)}
                style={({ pressed }) => [styles.option, active && styles.optionActive, pressed && { opacity: 0.85 }]}
              >
                <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={26} color={active ? colors.gold : colors.borderStrong} />
                <Ionicons name={o.icon} size={24} color={active ? colors.gold : colors.textFaint} />
                <View style={{ flex: 1 }}>
                  <Text style={[font.h3, { color: colors.text }]}>{o.title}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 15, fontWeight: '600', marginTop: 2 }}>{o.description}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <SectionTitle title="Inspección" icon="shield-checkmark-outline" />
        <View style={{ gap: spacing.lg }}>
          <SwitchRow
            icon="search-outline"
            label="El paquete fue inspeccionado"
            description="Revisión del contenido o del empaque en caseta."
            value={inspeccionado}
            onChange={setInspeccionado}
          />
          {inspeccionado && (
            <Field label="Inspeccionado por" required error={errores.inspeccionadoPor}>
              <Input
                icon="shield-outline"
                value={inspeccionadoPor}
                onChangeText={(v) => {
                  setInspeccionadoPor(v);
                  limpiarError('inspeccionadoPor');
                }}
                placeholder="Nombre de quien inspeccionó"
                autoCapitalize="words"
              />
            </Field>
          )}
        </View>
      </Card>

      <Card>
        <SectionTitle title="Registro" icon="information-circle-outline" />
        <View style={{ gap: 10 }}>
          <InfoItem icon="calendar-outline" label="Fecha" value={`${formatLongDate(now)} · ${formatTime(now)}`} />
          <InfoItem icon="shield-outline" label="Guardia" value={nombreGuardia} />
          <InfoItem icon="business-outline" label="Sucursal" value={session.sucursal.nombreSucursal} />
        </View>
      </Card>
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title="Registrar paquete" subtitle="Recepción de paquetería en caseta" right={<IconButton icon="close" label="Cancelar" onPress={salir} />} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingVertical: spacing.xl, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
          <Container>
            {isWide ? (
              <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' }}>
                <View style={{ flex: 1.15, gap: spacing.lg }}>{datosPaquete}</View>
                <View style={{ flex: 1, gap: spacing.lg }}>{entregaInspeccion}</View>
              </View>
            ) : (
              <View style={{ gap: spacing.lg }}>
                {datosPaquete}
                {entregaInspeccion}
              </View>
            )}
          </Container>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Container style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <View style={{ flex: 1 }}>
            <Text style={[font.h3, { color: colors.text }]} numberOfLines={1}>
              {destinatario.trim() ? `Para ${destinatario.trim()}` : 'Nuevo paquete'}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
              {OPCIONES_ENTREGA.find((o) => o.value === tipoEntrega)?.title}
              {proveedor.trim() ? ` · ${proveedor.trim()}` : ''}
            </Text>
          </View>
          <Button title="Registrar paquete" icon="cube" size="lg" onPress={enviar} loading={enviando} />
        </Container>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -spacing.sm },
  chip: {
    paddingHorizontal: 14,
    height: 42,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.bgElevated,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  chipActive: { backgroundColor: colors.goldSoft, borderColor: colors.gold, borderWidth: 2.5 },
  chipText: { color: colors.textMuted, fontWeight: '700', fontSize: 15 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  optionActive: { borderColor: colors.gold, borderWidth: 2.5, backgroundColor: colors.goldSoft },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderTopWidth: 1.5,
    borderTopColor: colors.borderStrong,
  },
});
