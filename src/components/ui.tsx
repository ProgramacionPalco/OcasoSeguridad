import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { colors, font, radius, shadow, spacing } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// ---------- Card ----------
export function Card({
  children,
  style,
  onPress,
  padded = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
}) {
  const content = (pressed = false) => (
    <View style={[styles.card, padded && { padding: spacing.lg + 2 }, pressed && styles.cardPressed, style]}>
      {children}
    </View>
  );
  if (!onPress) return content();
  return <Pressable onPress={onPress}>{({ pressed }) => content(pressed)}</Pressable>;
}

// ---------- Button ----------
// primary: azul marino sólido · accent: amarillo de marca · danger/success: sólidos
// secondary: blanco con borde · ghost: solo texto
type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'success';

const BTN: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.brand, fg: colors.onBrand },
  accent: { bg: colors.goldFill, fg: colors.onGold },
  secondary: { bg: colors.surface, fg: colors.brand, border: colors.borderStrong },
  ghost: { bg: 'transparent', fg: colors.textMuted },
  danger: { bg: colors.danger, fg: colors.onAccent },
  success: { bg: colors.success, fg: colors.onAccent },
};

export function Button({
  title,
  onPress,
  icon,
  variant = 'primary',
  loading,
  disabled,
  size = 'md',
  style,
  full,
}: {
  title: string;
  onPress?: () => void;
  icon?: IconName;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  full?: boolean;
}) {
  const h = size === 'sm' ? 42 : size === 'lg' ? 58 : 50;
  const { bg, fg, border } = BTN[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        { height: h, paddingHorizontal: size === 'sm' ? 16 : 22, backgroundColor: bg },
        border && { borderWidth: 1.5, borderColor: border },
        full && { alignSelf: 'stretch' },
        (disabled || loading) && { opacity: 0.45 },
        pressed && { opacity: 0.82, transform: [{ scale: 0.985 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={size === 'sm' ? 17 : 20} color={fg} />}
          <Text style={[styles.btnText, { color: fg, fontSize: size === 'sm' ? 15 : size === 'lg' ? 18 : 17 }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

// ---------- Field / Input ----------
export function Field({
  label,
  required,
  children,
  hint,
  error,
  style,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
  hint?: string;
  error?: string | null;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ gap: 7 }, style]}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={{ color: colors.danger }}> *</Text>}
      </Text>
      {children}
      {error ? (
        <View style={styles.fieldMsg}>
          <Ionicons name="alert-circle" size={15} color={colors.danger} />
          <Text style={[font.caption, { color: colors.danger, flex: 1 }]}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={[font.caption, { color: colors.textFaint }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Input({ icon, style, ref, ...props }: TextInputProps & { icon?: IconName; ref?: React.Ref<any> }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.input, focused && styles.inputFocused, props.multiline && { alignItems: 'flex-start', paddingVertical: 12 }]}>
      {icon && <Ionicons name={icon} size={19} color={focused ? colors.brand : colors.textFaint} style={props.multiline ? { marginTop: 2 } : undefined} />}
      <TextInput
        ref={ref}
        placeholderTextColor={colors.textFaint}
        selectionColor={colors.info}
        cursorColor={colors.brand}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[styles.inputText, props.multiline && { minHeight: 72, textAlignVertical: 'top' }, style]}
      />
    </View>
  );
}

// ---------- Chips ----------
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; icon?: IconName }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.chipRow}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && { opacity: 0.8 }]}
          >
            {active ? (
              <Ionicons name="checkmark-circle" size={17} color={colors.goldFill} />
            ) : (
              o.icon && <Ionicons name={o.icon} size={16} color={colors.textMuted} />
            )}
            <Text style={[styles.chipText, active && { color: colors.onBrand }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- Segmented ----------
// Pensado para ir dentro de la cabecera azul (AppHeader).
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; icon?: IconName; badge?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => [styles.segmentItem, active && styles.segmentActive, pressed && !active && { backgroundColor: colors.brandLine }]}
          >
            {o.icon && <Ionicons name={o.icon} size={18} color={active ? colors.onGold : colors.onBrandMuted} />}
            <Text style={[styles.segmentText, active && { color: colors.onGold }]}>{o.label}</Text>
            {o.badge !== undefined && o.badge > 0 && (
              <View style={[styles.segBadge, active && { backgroundColor: colors.brand }]}>
                <Text style={[styles.segBadgeText, active && { color: colors.onBrand }]}>{o.badge}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- Badge ----------
export function Badge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: 'neutral' | 'gold' | 'success' | 'danger' | 'info' | 'warning';
  icon?: IconName;
}) {
  const map = {
    neutral: [colors.surfaceAlt, colors.textMuted],
    gold: [colors.goldSoft, colors.goldDeep],
    success: [colors.successSoft, colors.success],
    danger: [colors.dangerSoft, colors.danger],
    info: [colors.infoSoft, colors.info],
    warning: [colors.warningSoft, colors.warning],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon && <Ionicons name={icon} size={13} color={fg} />}
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

// ---------- Switch row ----------
export function SwitchRow({
  label,
  description,
  value,
  onChange,
  icon,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon?: IconName;
}) {
  return (
    <Pressable onPress={() => onChange(!value)} style={[styles.switchRow, value && { borderColor: colors.brand }]}>
      {icon && (
        <View style={[styles.iconBubble, value && { backgroundColor: colors.brand }]}>
          <Ionicons name={icon} size={18} color={value ? colors.goldFill : colors.textMuted} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={[font.body, { color: colors.text, fontWeight: '700' }]}>{label}</Text>
        {description && <Text style={[font.caption, { color: colors.textMuted, marginTop: 2 }]}>{description}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.brand }}
        thumbColor={value ? colors.goldFill : '#FFFFFF'}
      />
    </Pressable>
  );
}

// ---------- Section title ----------
export function SectionTitle({ title, icon, right }: { title: string; icon?: IconName; right?: ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <View style={styles.sectionBar} />
      {icon && <Ionicons name={icon} size={17} color={colors.brand} />}
      <Text style={[font.overline, { color: colors.text, flex: 1 }]}>{title}</Text>
      {right}
    </View>
  );
}

// ---------- States ----------
export function EmptyState({
  icon = 'file-tray-outline',
  title,
  message,
  action,
}: {
  icon?: IconName;
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={36} color={colors.brand} />
      </View>
      <Text style={[font.h3, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      {message && <Text style={[font.body, { color: colors.textMuted, textAlign: 'center', maxWidth: 420, lineHeight: 24 }]}>{message}</Text>}
      {action}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title="No pudimos cargar la información"
      message={message}
      action={onRetry ? <Button title="Reintentar" icon="refresh" variant="secondary" onPress={onRetry} /> : undefined}
    />
  );
}

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <View style={styles.empty}>
      <ActivityIndicator size="large" color={colors.brand} />
      <Text style={[font.body, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

// ---------- Info row ----------
export function InfoItem({ icon, label, value }: { icon: IconName; label: string; value?: string | null }) {
  return (
    <View style={styles.infoItem}>
      <Ionicons name={icon} size={16} color={colors.textFaint} />
      <Text style={[font.caption, { color: colors.textFaint }]}>{label}</Text>
      <Text style={[font.label, { color: colors.text, flexShrink: 1 }]} numberOfLines={1}>
        {value?.toString().trim() ? value : '—'}
      </Text>
    </View>
  );
}

export function Avatar({ name, size = 44 }: { name?: string | null; size?: number }) {
  const initials = (name ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand }}>
      <Text style={{ color: colors.goldFill, fontWeight: '800', fontSize: size * 0.38, letterSpacing: 0.5 }}>{initials || '?'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  cardPressed: { backgroundColor: colors.surfaceAlt, transform: [{ scale: 0.995 }] },
  btn: {
    borderRadius: radius.md,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: { fontWeight: '800', letterSpacing: 0.1 },
  label: { ...font.label, color: colors.text },
  fieldMsg: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bgElevated,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 54,
  },
  inputFocused: { borderColor: colors.brand },
  inputText: { flex: 1, color: colors.text, fontSize: 17, fontWeight: '600', paddingVertical: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.bgElevated,
    borderWidth: 2,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { color: colors.textMuted, fontWeight: '700', fontSize: 16 },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.brandDeep,
    borderRadius: radius.md + 2,
    padding: 5,
    borderWidth: 1,
    borderColor: colors.brandLine,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: radius.md - 2,
  },
  segmentActive: { backgroundColor: colors.goldFill },
  segmentText: { color: colors.onBrandMuted, fontWeight: '800', fontSize: 16 },
  segBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 7,
    backgroundColor: colors.goldFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBadgeText: { color: colors.onGold, fontSize: 13, fontWeight: '900' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.sm, alignSelf: 'flex-start' },
  badgeText: { fontSize: 14, fontWeight: '800' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  iconBubble: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.md },
  sectionBar: { width: 4, height: 18, borderRadius: 2, backgroundColor: colors.goldFill },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 56, paddingHorizontal: 24 },
  emptyIcon: { width: 80, height: 80, borderRadius: 24, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
