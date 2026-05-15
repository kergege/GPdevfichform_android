import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { initCrashLogger } from '../src/crashLogger';

export default function RootLayout() {
  useEffect(() => { initCrashLogger(); }, []);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#1a3a5c' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="form" options={{ title: 'Fiche de Formation' }} />
      <Stack.Screen name="signature" options={{ title: 'Signature' }} />
      <Stack.Screen name="preview" options={{ title: 'Aperçu & Téléchargement' }} />
      <Stack.Screen name="archives" options={{ title: 'Fiches sauvegardées' }} />
      <Stack.Screen name="pending" options={{ title: 'Fiches en attente de signature' }} />
      <Stack.Screen name="patchnotes" options={{ title: 'Notes de version' }} />
    </Stack>
  );
}