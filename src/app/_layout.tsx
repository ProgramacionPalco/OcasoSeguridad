import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfirmProvider } from '@/components/Confirm';
import { ToastProvider } from '@/components/Toast';
import { SessionProvider, useSession } from '@/context/SessionContext';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { ready, session } = useSession();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="index" />
        <Stack.Screen name="visitantes/index" />
        <Stack.Screen name="visitantes/nueva" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="visitantes/[id]" />
        <Stack.Screen name="paqueteria/index" />
        <Stack.Screen name="paqueteria/nuevo" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="paqueteria/[id]" />
        <Stack.Screen name="empleados/index" />
        <Stack.Screen name="pases/index" />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Screen name="ajustes" options={{ animation: 'slide_from_bottom' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <ToastProvider>
          <ConfirmProvider>
            <StatusBar style="light" />
            <RootNavigator />
          </ConfirmProvider>
        </ToastProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
