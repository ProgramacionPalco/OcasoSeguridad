import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { getApiUrl, getDefaultApiUrl, setApiUrl } from '@/api/client';
import { sucursalesApi } from '@/api/seguridadPalco';
import { AppHeader, Container } from '@/components/layout';
import { useToast } from '@/components/Toast';
import { Badge, Button, Card, Field, Input, SectionTitle } from '@/components/ui';
import { useSession } from '@/context/SessionContext';
import { colors, font, spacing } from '@/theme';

export default function AjustesScreen() {
  const toast = useToast();
  const { session, nombreGuardia } = useSession();
  const [url, setUrl] = useState(getApiUrl());
  const [estado, setEstado] = useState<'idle' | 'probando' | 'ok' | 'error'>('idle');
  const [detalle, setDetalle] = useState('');

  const probar = async () => {
    const anterior = getApiUrl();
    setEstado('probando');
    await setApiUrl(url);
    try {
      const s = await sucursalesApi.listar();
      setEstado('ok');
      setDetalle(`${s.length} sucursales encontradas`);
    } catch (e: any) {
      setEstado('error');
      setDetalle(e.message);
      await setApiUrl(anterior);
    }
  };

  const guardar = async () => {
    await setApiUrl(url);
    toast('Servidor actualizado');
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title="Ajustes" subtitle="Conexión y sesión" />
      <ScrollView contentContainerStyle={{ paddingVertical: spacing.xl }}>
        <Container style={{ gap: spacing.xl, maxWidth: 760 }}>
          <Card>
            <SectionTitle title="Servidor API" icon="server-outline" />
            <View style={{ gap: spacing.lg }}>
              <Field label="Dirección del API" hint={`Predeterminado: ${getDefaultApiUrl()}`}>
                <Input icon="link-outline" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
              </Field>
              {estado === 'ok' && <Badge tone="success" icon="checkmark-circle" label={`Conectado · ${detalle}`} />}
              {estado === 'error' && <Badge tone="danger" icon="alert-circle" label={detalle} />}
              <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
                <Button title="Probar conexión" icon="pulse-outline" variant="secondary" onPress={probar} loading={estado === 'probando'} />
                <Button title="Restablecer" variant="ghost" onPress={() => setUrl(getDefaultApiUrl())} />
                <Button title="Guardar" icon="save-outline" onPress={guardar} style={{ marginLeft: 'auto' }} />
              </View>
            </View>
          </Card>

          {session && (
            <Card>
              <SectionTitle title="Turno actual" icon="shield-outline" />
              <Text style={[font.h3, { color: colors.text }]}>{nombreGuardia}</Text>
              <Text style={{ color: colors.textMuted, marginTop: 4 }}>{session.sucursal.nombreSucursal}</Text>
            </Card>
          )}

          <Text style={{ color: colors.textFaint, textAlign: 'center' }}>
            Ocaso Seguridad v{Constants.expoConfig?.version ?? '1.0.0'}
          </Text>
        </Container>
      </ScrollView>
    </View>
  );
}
