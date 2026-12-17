import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '@/theme';

type Tone = 'success' | 'error' | 'info';
interface ToastMsg {
  id: number;
  tone: Tone;
  text: string;
}

const Ctx = createContext<(text: string, tone?: Tone) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  // useState (no useRef().current) para crear el valor una sola vez sin leer refs durante el render.
  const [anim] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();

  const show = useCallback(
    (text: string, tone: Tone = 'success') => {
      if (timer.current) clearTimeout(timer.current);
      setMsg({ id: Date.now(), text, tone });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          tone === 'error' ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
      }
      Animated.spring(anim, { toValue: 1, useNativeDriver: Platform.OS !== 'web', friction: 8 }).start();
      timer.current = setTimeout(() => {
        Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: Platform.OS !== 'web' }).start(() => setMsg(null));
      }, tone === 'error' ? 4200 : 2800);
    },
    [anim],
  );

  const tones = {
    success: { icon: 'checkmark-circle' as const, color: colors.success },
    error: { icon: 'alert-circle' as const, color: colors.danger },
    info: { icon: 'information-circle' as const, color: colors.info },
  };

  return (
    <Ctx.Provider value={show}>
      {children}
      {msg && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              bottom: insets.bottom + 24,
              borderLeftColor: tones[msg.tone].color,
              opacity: anim,
              transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
            },
          ]}
        >
          <Ionicons name={tones[msg.tone].icon} size={22} color={tones[msg.tone].color} />
          <Text style={styles.text}>{msg.text}</Text>
        </Animated.View>
      )}
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: 560,
    marginHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderLeftWidth: 4,
    ...shadow.card,
  },
  text: { color: colors.text, fontSize: 15, fontWeight: '600', flexShrink: 1 },
});
