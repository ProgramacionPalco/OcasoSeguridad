import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, gradients, radius, spacing } from '@/theme';

export const MAX_WIDTH = 1180;

export function useLayout() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;
  const isWide = width >= 1000;
  const gutter = isTablet ? spacing.xxl : spacing.lg;
  const contentWidth = Math.min(width, MAX_WIDTH) - gutter * 2;
  return { width, isTablet, isWide, gutter, contentWidth, columns: isWide ? 3 : isTablet ? 2 : 1 };
}

export function Container({ children, style }: { children: ReactNode; style?: any }) {
  const { gutter } = useLayout();
  return <View style={[{ width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: gutter }, style]}>{children}</View>;
}

/** Cabecera azul marino con texto blanco: el mayor contraste posible a pleno sol. */
export function AppHeader({
  title,
  subtitle,
  back = true,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={gradients.header} style={[styles.header, { paddingTop: insets.top + 12 }]}>
      <Container>
        <View style={styles.headerRow}>
          {back ? (
            <Pressable
              hitSlop={10}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressedOnDark]}
              accessibilityLabel="Regresar"
            >
              <Ionicons name="arrow-back" size={24} color={colors.onBrand} />
            </Pressable>
          ) : (
            <BrandLogo size={46} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={[font.h2, { color: colors.onBrand }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={[font.caption, { color: colors.onBrandMuted, marginTop: 2 }]} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {right}
        </View>
        {children}
      </Container>
      <View style={styles.accentLine} />
    </LinearGradient>
  );
}

/** Logo de la marca en un recuadro azul con borde claro (va sobre fondos oscuros o claros). */
export function BrandLogo({ size = 46, padding }: { size?: number; padding?: number }) {
  const pad = padding ?? Math.round(size * 0.12);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: colors.brandDeep,
        borderWidth: 1.5,
        borderColor: 'rgba(255, 193, 7, 0.55)',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Image source={require('../../assets/logo.png')} style={{ width: size - pad * 2, height: size - pad * 2 }} />
    </View>
  );
}

/** Botón para la cabecera azul (icono y texto blancos). */
export function IconButton({ icon, onPress, label }: { icon: any; onPress: () => void; label?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.iconBtn, pressed && styles.pressedOnDark]}>
      <Ionicons name={icon} size={22} color={colors.onBrand} />
      {label ? <Text style={{ color: colors.onBrand, fontWeight: '700', fontSize: 16 }}>{label}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: spacing.lg + 2 },
  accentLine: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: colors.goldFill },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 50, marginBottom: 2 },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: colors.brandLine,
  },
  iconBtn: {
    height: 48,
    minWidth: 48,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: colors.brandLine,
  },
  pressedOnDark: { backgroundColor: 'rgba(255, 255, 255, 0.22)' },
});
