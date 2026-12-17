import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import type { PaseSalida } from '@/api/types';
import { colors, font, radius, shadow } from '@/theme';
import { elapsed, formatTime, parseLocal } from '@/utils/date';
import { Avatar, Badge, Button, InfoItem } from './ui';

export const paseFuera = (p: PaseSalida) => !!parseLocal(p.horaSalida) && !parseLocal(p.horaRegreso);
export const paseConRegreso = (p: PaseSalida) => p.regresa === 1;

export function PaseCard({
  pase,
  onSalida,
  onRegreso,
  loading,
}: {
  pase: PaseSalida;
  onSalida?: () => void;
  onRegreso?: () => void;
  loading?: boolean;
}) {
  const fuera = paseFuera(pase);
  const autorizado = !!pase.autorizado;
  const acento = fuera ? colors.warning : autorizado ? colors.success : colors.border;

  return (
    <View style={[styles.card, { borderLeftWidth: 3, borderLeftColor: acento }]}>
      <View style={styles.top}>
        <Avatar name={pase.nombreEmpleado} size={48} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[font.h3, { color: colors.text }]} numberOfLines={1}>
            {pase.nombreEmpleado || `Empleado #${pase.idEmpleado ?? '—'}`}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {fuera ? (
              <Badge tone="warning" icon="walk-outline" label={`Fuera · ${elapsed(pase.horaSalida)}`} />
            ) : autorizado ? (
              <Badge tone="success" icon="checkmark-circle-outline" label="Autorizado" />
            ) : (
              <Badge tone="neutral" icon="time-outline" label="Esperando autorización" />
            )}
            {paseConRegreso(pase) ? (
              <Badge tone="info" icon="return-down-back-outline" label="Con regreso" />
            ) : (
              <Badge icon="arrow-forward-outline" label="Sin regreso" />
            )}
          </View>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <InfoItem icon="document-text-outline" label="Motivo" value={pase.motivo} />
      </View>

      {pase.comentario?.trim() ? (
        <View style={styles.obs}>
          <Ionicons name="chatbubble-ellipses-outline" size={14} color={colors.textFaint} />
          <Text style={{ color: colors.textMuted, fontSize: 15, fontWeight: '600', flex: 1 }}>{pase.comentario.trim()}</Text>
        </View>
      ) : null}

      {!fuera && !autorizado ? (
        <View style={styles.aviso}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.warning} />
          <Text style={{ color: colors.warning, fontSize: 14, fontWeight: '700', flex: 1 }}>
            Le falta la firma del jefe o de Recursos Humanos. No puede salir todavía.
          </Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.time}>
          <Ionicons name="create-outline" size={16} color={colors.textFaint} />
          <Text style={styles.timeLabel}>Solicitado</Text>
          <Text style={styles.timeText}>{formatTime(pase.fecha)}</Text>
        </View>
        {fuera ? (
          <View style={styles.time}>
            <Ionicons name="log-out-outline" size={16} color={colors.warning} />
            <Text style={styles.timeLabel}>Salió</Text>
            <Text style={styles.timeText}>{formatTime(pase.horaSalida)}</Text>
          </View>
        ) : null}

        {fuera && onRegreso ? (
          <Button title="Registrar regreso" icon="enter-outline" size="sm" variant="success" onPress={onRegreso} loading={loading} style={{ marginLeft: 'auto' }} />
        ) : null}
        {!fuera && onSalida ? (
          <Button
            title="Registrar salida"
            icon="exit-outline"
            size="sm"
            variant="danger"
            onPress={onSalida}
            loading={loading}
            disabled={!autorizado}
            style={{ marginLeft: 'auto' }}
          />
        ) : null}
      </View>
    </View>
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
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  obs: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: radius.sm, backgroundColor: colors.bgElevated },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: radius.sm, backgroundColor: colors.warningSoft },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, flexWrap: 'wrap' },
  time: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeLabel: { color: colors.textFaint, fontSize: 14, fontWeight: '600' },
  timeText: { color: colors.text, fontWeight: '700', fontSize: 14 },
});
