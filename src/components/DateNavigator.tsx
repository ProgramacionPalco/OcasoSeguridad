import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/theme';
import { formatLongDate, isSameDay } from '@/utils/date';

export function DateNavigator({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [picker, setPicker] = useState(false);
  const today = new Date();
  const isToday = isSameDay(value, today);
  const shift = (days: number) => {
    const d = new Date(value);
    d.setDate(d.getDate() + days);
    if (d > today) return;
    onChange(d);
  };

  return (
    <View style={styles.wrap}>
      <Pressable onPress={() => shift(-1)} style={styles.arrow} hitSlop={6}>
        <Ionicons name="chevron-back" size={20} color={colors.text} />
      </Pressable>
      <Pressable onPress={() => Platform.OS !== 'web' && setPicker(true)} style={styles.center}>
        <Ionicons name="calendar-outline" size={17} color={colors.gold} />
        <Text style={styles.text}>{isToday ? 'Hoy · ' : ''}{formatLongDate(value)}</Text>
      </Pressable>
      <Pressable onPress={() => shift(1)} disabled={isToday} style={[styles.arrow, isToday && { opacity: 0.35 }]} hitSlop={6}>
        <Ionicons name="chevron-forward" size={20} color={colors.text} />
      </Pressable>
      {!isToday && (
        <Pressable onPress={() => onChange(new Date())} style={styles.today}>
          <Text style={{ color: colors.onGold, fontWeight: '900', fontSize: 15 }}>Hoy</Text>
        </Pressable>
      )}
      {picker && (
        <DateTimePicker
          value={value}
          mode="date"
          maximumDate={today}
          onChange={(e, d) => {
            setPicker(false);
            if (e.type === 'set' && d) onChange(d);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  arrow: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  center: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 40 },
  text: { color: colors.text, fontWeight: '700', fontSize: 15 },
  today: { paddingHorizontal: 14, height: 40, borderRadius: 10, backgroundColor: colors.goldFill, alignItems: 'center', justifyContent: 'center' },
});
