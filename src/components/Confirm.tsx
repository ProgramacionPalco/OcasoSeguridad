import { Ionicons } from '@expo/vector-icons';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '@/theme';
import { Button, type IconName } from './ui';

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'gold' | 'danger' | 'success';
  icon?: IconName;
}

const Ctx = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<(v: boolean) => void>(() => {});

  const confirm = useCallback(
    (o: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolver.current = resolve;
        setOpts(o);
      }),
    [],
  );

  const close = (v: boolean) => {
    setOpts(null);
    resolver.current(v);
  };

  const toneColor = opts?.tone === 'danger' ? colors.danger : opts?.tone === 'success' ? colors.success : colors.brand;

  return (
    <Ctx.Provider value={confirm}>
      {children}
      <Modal visible={!!opts} transparent animationType="fade" onRequestClose={() => close(false)}>
        <Pressable style={styles.backdrop} onPress={() => close(false)}>
          <Pressable style={styles.dialog} onPress={() => {}}>
            <View style={[styles.icon, { backgroundColor: toneColor + '22' }]}>
              <Ionicons name={opts?.icon ?? 'help-circle-outline'} size={30} color={toneColor} />
            </View>
            <Text style={[font.h3, { color: colors.text, textAlign: 'center', fontSize: 19 }]}>{opts?.title}</Text>
            {opts?.message ? (
              <Text style={[font.body, { color: colors.textMuted, textAlign: 'center', lineHeight: 21 }]}>{opts.message}</Text>
            ) : null}
            <View style={styles.actions}>
              <Button title={opts?.cancelText ?? 'Cancelar'} variant="secondary" onPress={() => close(false)} style={{ flex: 1 }} />
              <Button
                title={opts?.confirmText ?? 'Confirmar'}
                variant={opts?.tone === 'danger' ? 'danger' : opts?.tone === 'success' ? 'success' : 'primary'}
                onPress={() => close(true)}
                style={{ flex: 1 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Ctx.Provider>
  );
}

export const useConfirm = () => useContext(Ctx);

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.xl,
    alignItems: 'center',
    gap: 12,
  },
  icon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 12, alignSelf: 'stretch' },
});
