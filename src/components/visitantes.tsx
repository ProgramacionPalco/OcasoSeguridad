import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BitacoraVisitantes, VisitantePersona } from '@/api/types';
import { colors, font, radius, shadow } from '@/theme';
import { elapsed, formatDate, formatTime, parseLocal } from '@/utils/date';
import { Avatar, Badge, Button, InfoItem, type IconName } from './ui';

export const TIPOS_REGISTRO: { value: string; label: string; icon: IconName }[] = [
  // El API guarda un código de una letra (los registros existentes usan "V").
  { value: 'V', label: 'Visitante', icon: 'person-outline' },
  { value: 'P', label: 'Proveedor', icon: 'briefcase-outline' },
  { value: 'C', label: 'Contratista', icon: 'construct-outline' },
  { value: 'O', label: 'Otro', icon: 'ellipsis-horizontal' },
];

export const TIPOS_IDENTIFICACION: { value: string; label: string; icon: IconName }[] = [
  { value: 'INE', label: 'INE', icon: 'card-outline' },
  { value: 'Licencia', label: 'Licencia', icon: 'car-outline' },
  { value: 'Pasaporte', label: 'Pasaporte', icon: 'globe-outline' },
  { value: 'Gafete empresa', label: 'Gafete empresa', icon: 'id-card-outline' },
  { value: 'Otra', label: 'Otra', icon: 'document-outline' },
];

const tipoDe = (tipo?: string | null) =>
  TIPOS_REGISTRO.find((t) => t.value.toLowerCase() === (tipo ?? '').toLowerCase() || t.label.toLowerCase() === (tipo ?? '').toLowerCase());

export const tipoIcon = (tipo?: string | null): IconName => tipoDe(tipo)?.icon ?? 'person-outline';
export const tipoLabel = (tipo?: string | null) => tipoDe(tipo)?.label ?? tipo ?? 'Visitante';

export const estaDentro = (p: VisitantePersona) => !!parseLocal(p.horaEntrada) && !parseLocal(p.horaSalida);

export function PersonaCard({
  persona,
  onSalida,
  loading,
  showSucursal,
}: {
  persona: VisitantePersona;
  onSalida?: () => void;
  loading?: boolean;
  showSucursal?: boolean;
}) {
  const dentro = estaDentro(persona);
  return (
    <View style={[styles.card, dentro && styles.cardDentro]}>
      <View style={styles.top}>
        <Avatar name={persona.nombreCompleto} size={48} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[font.h3, { color: colors.text }]} numberOfLines={1}>
            {persona.nombreCompleto || 'Sin nombre'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            <Badge icon={tipoIcon(persona.tipoRegistro)} label={tipoLabel(persona.tipoRegistro)} />
            {dentro ? (
              <Badge tone="success" icon="enter-outline" label={`Dentro · ${elapsed(persona.horaEntrada)}`} />
            ) : (
              <Badge tone="neutral" icon="exit-outline" label="Salió" />
            )}
          </View>
        </View>
        {persona.numeroGafete ? (
          <View style={styles.gafete}>
            <Text style={styles.gafeteLabel}>GAFETE</Text>
            <Text style={styles.gafeteNum}>{persona.numeroGafete}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.info}>
        <InfoItem icon="business-outline" label="Compañía" value={persona.compania} />
        <InfoItem icon="person-circle-outline" label="Visita a" value={persona.visitaA} />
        {persona.vehiculo || persona.numeroPlacas ? (
          <InfoItem icon="car-sport-outline" label="Placas" value={persona.numeroPlacas || 'Con vehículo'} />
        ) : null}
        {persona.tipoIdentificacion ? (
          <InfoItem icon="card-outline" label={persona.tipoIdentificacion} value={persona.numeroIdentificacion} />
        ) : null}
        {showSucursal && persona.nombreSucursal ? <InfoItem icon="location-outline" label="Sucursal" value={persona.nombreSucursal} /> : null}
      </View>

      {persona.observaciones ? (
        <View style={styles.obs}>
          <Ionicons name="chatbubble-ellipses-outline" size={14} color={colors.textFaint} />
          <Text style={{ color: colors.textMuted, fontSize: 15, fontWeight: '600', flex: 1 }}>{persona.observaciones}</Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.time}>
          <Ionicons name="log-in-outline" size={16} color={colors.success} />
          <Text style={styles.timeText}>{formatTime(persona.horaEntrada)}</Text>
        </View>
        <View style={styles.time}>
          <Ionicons name="log-out-outline" size={16} color={dentro ? colors.textFaint : colors.danger} />
          <Text style={styles.timeText}>{formatTime(persona.horaSalida)}</Text>
          {!dentro && persona.guardiaSalida ? <Text style={{ color: colors.textFaint, fontSize: 14, fontWeight: '600' }}> · {persona.guardiaSalida}</Text> : null}
        </View>
        {dentro && onSalida ? (
          <Button title="Registrar salida" icon="exit-outline" size="sm" variant="danger" onPress={onSalida} loading={loading} style={{ marginLeft: 'auto' }} />
        ) : null}
      </View>
    </View>
  );
}

export function BitacoraCard({ bitacora, onPress }: { bitacora: BitacoraVisitantes; onPress: () => void }) {
  const personas = bitacora.personas ?? [];
  const dentro = personas.filter(estaDentro).length;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.surfaceAlt }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={styles.folioIcon}>
          <Ionicons name="document-text" size={22} color={colors.gold} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.gold, fontWeight: '800', fontSize: 15, letterSpacing: 0.3 }}>{bitacora.folio || `#${bitacora.id}`}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 15, fontWeight: '600', marginTop: 2 }}>
            {formatDate(bitacora.fechaBitacora)} · {bitacora.nombreSucursal || 'Sin sucursal'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textFaint} />
      </View>

      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Badge tone={bitacora.estatus === 'Abierta' ? 'info' : 'neutral'} label={bitacora.estatus || '—'} />
        <Badge icon="people-outline" label={`${personas.length} ${personas.length === 1 ? 'persona' : 'personas'}`} />
        {dentro > 0 && <Badge tone="success" icon="enter-outline" label={`${dentro} dentro`} />}
        {bitacora.sePresentoPercance ? <Badge tone="danger" icon="warning-outline" label="Percance" /> : null}
      </View>

      <View style={{ gap: 4 }}>
        {personas.slice(0, 3).map((p) => (
          <Text key={p.id} style={{ color: colors.text, fontSize: 14 }} numberOfLines={1}>
            <Text style={{ color: estaDentro(p) ? colors.success : colors.textFaint }}>● </Text>
            {p.nombreCompleto} <Text style={{ color: colors.textFaint }}>· {p.compania || p.visitaA || ''}</Text>
          </Text>
        ))}
        {personas.length > 3 && <Text style={{ color: colors.textFaint, fontSize: 15, fontWeight: '600' }}>+ {personas.length - 3} más</Text>}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name="shield-outline" size={16} color={colors.textFaint} />
        <Text style={{ color: colors.textFaint, fontSize: 14, fontWeight: '600' }}>{bitacora.nombreGuardia || '—'}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 14,
    ...shadow.card,
  },
  cardDentro: { borderLeftWidth: 3, borderLeftColor: colors.success },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  gafete: { alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.md, backgroundColor: colors.goldSoft, borderWidth: 1.5, borderColor: colors.gold },
  gafeteLabel: { color: colors.gold, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  gafeteNum: { color: colors.gold, fontSize: 20, fontWeight: '800' },
  info: { gap: 8 },
  obs: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: radius.sm, backgroundColor: colors.bgElevated },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, flexWrap: 'wrap' },
  time: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeText: { color: colors.text, fontWeight: '700', fontSize: 14 },
  folioIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
});
