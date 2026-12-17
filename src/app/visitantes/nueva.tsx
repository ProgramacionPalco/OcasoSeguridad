import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { visitantesApi } from '@/api/seguridadPalco';
import type { CrearVisitantePersona } from '@/api/types';
import { useConfirm } from '@/components/Confirm';
import { AppHeader, Container, IconButton, useLayout } from '@/components/layout';
import { useToast } from '@/components/Toast';
import { TIPOS_IDENTIFICACION, TIPOS_REGISTRO, tipoIcon, tipoLabel } from '@/components/visitantes';
import { Avatar, Badge, Button, Card, ChipGroup, Field, InfoItem, Input, SectionTitle, SwitchRow } from '@/components/ui';
import { useRequiredSession } from '@/context/SessionContext';
import { colors, font, radius, spacing } from '@/theme';
import { formatLongDate, formatTime, toDateParam, toLocalIso } from '@/utils/date';

interface PersonaForm {
  tipoRegistro: string;
  nombreCompleto: string;
  compania: string;
  visitaA: string;
  tipoIdentificacion: string | null;
  numeroIdentificacion: string;
  numeroGafete: string;
  conVehiculo: boolean;
  vehiculo: string;
  numeroPlacas: string;
  observaciones: string;
}

type PersonaLocal = CrearVisitantePersona & { key: string };

const vacia = (): PersonaForm => ({
  tipoRegistro: 'V',
  nombreCompleto: '',
  compania: '',
  visitaA: '',
  tipoIdentificacion: 'INE',
  numeroIdentificacion: '',
  numeroGafete: '',
  conVehiculo: false,
  vehiculo: '',
  numeroPlacas: '',
  observaciones: '',
});

const t = (s: string) => s.trim() || null;

export default function NuevaBitacoraScreen() {
  const { session, nombreGuardia } = useRequiredSession();
  const toast = useToast();
  const confirm = useConfirm();
  const insets = useSafeAreaInsets();
  const { isTablet, isWide } = useLayout();
  const nombreRef = useRef<any>(null);

  const [gerente, setGerente] = useState('');
  const [percance, setPercance] = useState(false);
  const [comentarios, setComentarios] = useState('');
  const [personas, setPersonas] = useState<PersonaLocal[]>([]);
  const [form, setForm] = useState<PersonaForm>(vacia());
  const [errores, setErrores] = useState<Partial<Record<keyof PersonaForm, string>>>({});
  const [enviando, setEnviando] = useState(false);

  const set = <K extends keyof PersonaForm>(k: K, v: PersonaForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errores[k]) setErrores((e) => ({ ...e, [k]: undefined }));
  };

  const formTieneDatos = !!(form.nombreCompleto.trim() || form.visitaA.trim() || form.compania.trim() || form.numeroGafete.trim());

  const validar = (f: PersonaForm) => {
    const e: typeof errores = {};
    if (!f.nombreCompleto.trim()) e.nombreCompleto = 'Escribe el nombre completo.';
    if (!f.visitaA.trim()) e.visitaA = 'Indica a quién visita.';
    if (f.conVehiculo && !f.numeroPlacas.trim()) e.numeroPlacas = 'Captura las placas del vehículo.';
    if (personas.some((p) => f.numeroGafete.trim() && p.numeroGafete === f.numeroGafete.trim()))
      e.numeroGafete = 'Este gafete ya está asignado en esta bitácora.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const aPersona = (f: PersonaForm): PersonaLocal => ({
    key: `${Date.now()}-${Math.random()}`,
    tipoRegistro: f.tipoRegistro,
    nombreCompleto: f.nombreCompleto.trim(),
    compania: t(f.compania),
    visitaA: f.visitaA.trim(),
    tipoIdentificacion: f.tipoIdentificacion,
    numeroIdentificacion: t(f.numeroIdentificacion),
    numeroGafete: t(f.numeroGafete),
    vehiculo: f.conVehiculo,
    numeroPlacas: f.conVehiculo ? t(f.numeroPlacas)?.toUpperCase() ?? null : null,
    // El API no tiene campo para describir el vehículo: se agrega a observaciones
    observaciones: t([f.conVehiculo && f.vehiculo.trim() ? `Vehículo: ${f.vehiculo.trim()}` : '', f.observaciones.trim()].filter(Boolean).join(' · ')),
    horaEntrada: toLocalIso(new Date()),
    guardiaEntrada: nombreGuardia,
  });

  const agregar = () => {
    if (!validar(form)) return false;
    setPersonas((p) => [...p, aPersona(form)]);
    // Conserva compañía y "visita a" para registrar rápido a acompañantes
    setForm((f) => ({ ...vacia(), compania: f.compania, visitaA: f.visitaA, tipoRegistro: f.tipoRegistro }));
    toast('Persona agregada a la bitácora', 'info');
    setTimeout(() => nombreRef.current?.focus(), 50);
    return true;
  };

  const quitar = (key: string) => setPersonas((p) => p.filter((x) => x.key !== key));

  const enviar = async () => {
    let lista = personas;
    if (formTieneDatos) {
      if (!validar(form)) {
        toast('Completa o limpia los datos de la persona en captura.', 'error');
        return;
      }
      lista = [...personas, aPersona(form)];
    }
    if (lista.length === 0) {
      toast('Agrega al menos una persona a la bitácora.', 'error');
      return;
    }
    const ok = await confirm({
      title: 'Registrar bitácora',
      message: `Se registrará la entrada de ${lista.length} ${lista.length === 1 ? 'persona' : 'personas'} en ${session.sucursal.nombreSucursal}.`,
      confirmText: 'Registrar',
      icon: 'shield-checkmark-outline',
    });
    if (!ok) return;

    setEnviando(true);
    try {
      const res = await visitantesApi.crearBitacora({
        fechaBitacora: `${toDateParam(new Date())}T00:00:00`,
        nombreGerenteSeguridad: t(gerente),
        sePresentoPercance: percance,
        comentariosGenerales: t(comentarios),
        idGuardia: String(session.guardia.id),
        nombreGuardia,
        idSucursal: session.sucursal.id,
        personas: lista.map(({ key, ...p }) => p),
      });
      toast(res?.mensaje || 'Bitácora registrada correctamente.');
      if (res?.id) router.replace({ pathname: '/visitantes/[id]', params: { id: String(res.id), nueva: '1' } });
      else router.back();
    } catch (e: any) {
      toast(e.message, 'error');
    } finally {
      setEnviando(false);
    }
  };

  const salir = async () => {
    if (personas.length || formTieneDatos || gerente || comentarios) {
      const ok = await confirm({
        title: '¿Descartar captura?',
        message: 'Se perderán los datos que no has registrado.',
        confirmText: 'Descartar',
        tone: 'danger',
        icon: 'trash-outline',
      });
      if (!ok) return;
    }
    router.back();
  };

  const twoCols = isTablet;

  // ---------- Bloques ----------
  const datosGenerales = (
    <Card>
      <SectionTitle title="Datos generales" icon="clipboard-outline" />
      <View style={{ gap: spacing.lg }}>
        <View style={styles.metaGrid}>
          <InfoItem icon="calendar-outline" label="Fecha" value={formatLongDate(new Date())} />
          <InfoItem icon="shield-outline" label="Guardia" value={nombreGuardia} />
          <InfoItem icon="business-outline" label="Sucursal" value={session.sucursal.nombreSucursal} />
        </View>
        <Field label="Gerente de seguridad">
          <Input icon="person-outline" value={gerente} onChangeText={setGerente} placeholder="Nombre del gerente en turno" autoCapitalize="words" />
        </Field>
        <SwitchRow
          icon="warning-outline"
          label="¿Se presentó algún percance?"
          description={percance ? 'Describe lo ocurrido en comentarios generales.' : 'Sin incidentes'}
          value={percance}
          onChange={setPercance}
        />
        <Field label="Comentarios generales">
          <Input icon="chatbox-outline" value={comentarios} onChangeText={setComentarios} placeholder="Observaciones de la bitácora" multiline />
        </Field>
      </View>
    </Card>
  );

  const listaPersonas = (
    <Card>
      <SectionTitle
        title={`Personas en la bitácora (${personas.length})`}
        icon="people-outline"
        right={personas.length ? <Badge tone="gold" label={`${personas.length}`} /> : null}
      />
      {personas.length === 0 ? (
        <View style={styles.emptyPersonas}>
          <Ionicons name="person-add-outline" size={28} color={colors.textFaint} />
          <Text style={{ color: colors.textMuted, textAlign: 'center' }}>
            Captura los datos y presiona <Text style={{ color: colors.gold, fontWeight: '700' }}>Agregar persona</Text>.{'\n'}Puedes registrar varias personas del mismo grupo.
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {personas.map((p) => (
            <View key={p.key} style={styles.personaRow}>
              <Avatar name={p.nombreCompleto} size={40} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>
                  {p.nombreCompleto}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
                  <Ionicons name={tipoIcon(p.tipoRegistro)} size={11} /> {tipoLabel(p.tipoRegistro)} · {p.compania || 'Sin compañía'} · Visita a {p.visitaA}
                </Text>
                <Text style={{ color: colors.textFaint, fontSize: 14, fontWeight: '600' }}>
                  Entrada {formatTime(p.horaEntrada)}
                  {p.numeroGafete ? ` · Gafete ${p.numeroGafete}` : ''}
                  {p.numeroPlacas ? ` · ${p.numeroPlacas}` : ''}
                </Text>
              </View>
              <Pressable onPress={() => quitar(p.key)} hitSlop={8} style={styles.removeBtn}>
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </Card>
  );

  const row = (a: React.ReactNode, b: React.ReactNode) => (
    <View style={{ flexDirection: isWide ? 'row' : 'column', gap: spacing.lg }}>
      <View style={{ flex: 1 }}>{a}</View>
      <View style={{ flex: 1 }}>{b}</View>
    </View>
  );

  const formPersona = (
    <Card style={{ borderColor: colors.gold, borderWidth: 2 }}>
      <SectionTitle title="Capturar persona" icon="person-add-outline" />
      <View style={{ gap: spacing.lg }}>
        <Field label="Tipo de registro" required>
          <ChipGroup options={TIPOS_REGISTRO} value={form.tipoRegistro} onChange={(v) => set('tipoRegistro', v)} />
        </Field>

        <Field label="Nombre completo" required error={errores.nombreCompleto}>
          <Input
            ref={nombreRef}
            icon="person-outline"
            value={form.nombreCompleto}
            onChangeText={(v) => set('nombreCompleto', v)}
            placeholder="Nombre y apellidos"
            autoCapitalize="words"
            returnKeyType="next"
          />
        </Field>

        {row(
          <Field label="Compañía">
            <Input icon="business-outline" value={form.compania} onChangeText={(v) => set('compania', v)} placeholder="Empresa de procedencia" autoCapitalize="words" />
          </Field>,
          <Field label="Visita a" required error={errores.visitaA}>
            <Input icon="person-circle-outline" value={form.visitaA} onChangeText={(v) => set('visitaA', v)} placeholder="Persona o área que visita" autoCapitalize="words" />
          </Field>,
        )}

        <Field label="Identificación">
          <ChipGroup options={TIPOS_IDENTIFICACION} value={form.tipoIdentificacion} onChange={(v) => set('tipoIdentificacion', v)} />
        </Field>

        {row(
          <Field label="Número de identificación">
            <Input icon="card-outline" value={form.numeroIdentificacion} onChangeText={(v) => set('numeroIdentificacion', v)} placeholder="Folio o clave" autoCapitalize="characters" />
          </Field>,
          <Field label="Número de gafete" error={errores.numeroGafete}>
            <Input icon="id-card-outline" value={form.numeroGafete} onChangeText={(v) => set('numeroGafete', v)} placeholder="Gafete asignado" keyboardType="number-pad" />
          </Field>,
        )}

        <SwitchRow icon="car-sport-outline" label="Llega en vehículo" value={form.conVehiculo} onChange={(v) => set('conVehiculo', v)} />
        {form.conVehiculo &&
          row(
            <Field label="Vehículo">
              <Input icon="car-outline" value={form.vehiculo} onChangeText={(v) => set('vehiculo', v)} placeholder="Marca, modelo y color (va a observaciones)" autoCapitalize="words" />
            </Field>,
            <Field label="Placas" required error={errores.numeroPlacas}>
              <Input icon="keypad-outline" value={form.numeroPlacas} onChangeText={(v) => set('numeroPlacas', v)} placeholder="ABC-123-D" autoCapitalize="characters" />
            </Field>,
          )}

        <Field label="Observaciones">
          <Input icon="chatbubble-ellipses-outline" value={form.observaciones} onChangeText={(v) => set('observaciones', v)} placeholder="Material que ingresa, motivo de visita, etc." multiline />
        </Field>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button title="Limpiar" variant="ghost" icon="refresh" onPress={() => { setForm(vacia()); setErrores({}); }} />
          <Button title="Agregar persona" icon="add-circle-outline" variant="secondary" onPress={agregar} style={{ flex: 1 }} />
        </View>
      </View>
    </Card>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title="Nueva bitácora"
        subtitle="Registro de entrada de visitantes"
        right={<IconButton icon="close" label="Cancelar" onPress={salir} />}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingVertical: spacing.xl, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
          <Container>
            {twoCols ? (
              <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' }}>
                <View style={{ flex: 1.15, gap: spacing.lg }}>{formPersona}</View>
                <View style={{ flex: 1, gap: spacing.lg }}>
                  {listaPersonas}
                  {datosGenerales}
                </View>
              </View>
            ) : (
              <View style={{ gap: spacing.lg }}>
                {formPersona}
                {listaPersonas}
                {datosGenerales}
              </View>
            )}
          </Container>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Container style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <View style={{ flex: 1 }}>
            <Text style={[font.h3, { color: colors.text }]}>
              {personas.length + (formTieneDatos ? 1 : 0)} {personas.length + (formTieneDatos ? 1 : 0) === 1 ? 'persona' : 'personas'}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
              {formTieneDatos ? 'Incluye a la persona en captura' : 'Listas para registrar entrada'}
            </Text>
          </View>
          <Button title="Registrar bitácora" icon="shield-checkmark" size="lg" onPress={enviar} loading={enviando} />
        </Container>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  metaGrid: { gap: 10, padding: 14, borderRadius: radius.md, backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border },
  emptyPersonas: { alignItems: 'center', gap: 10, paddingVertical: 24, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.borderStrong },
  personaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border },
  removeBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.dangerSoft },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 14, backgroundColor: 'rgba(255, 255, 255, 0.98)', borderTopWidth: 1.5, borderTopColor: colors.borderStrong },
});
