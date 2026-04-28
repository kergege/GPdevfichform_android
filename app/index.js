import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, BackHandler, Image, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { APP_TAGLINE, APP_VERSION, LAST_VERSION_KEY, SESSION_KEY } from '../constants';
import { useStore } from '../store';

export default function HomeScreen() {
  const router = useRouter();
  const { updateFormData, resetForm } = useStore();
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    checkSession();

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        checkSession();
      }
      appState.current = nextState;
    });

    return () => subscription.remove();
  }, []);

  const checkSession = async () => {
    try {
      const session = await SecureStore.getItemAsync(SESSION_KEY);
      if (!session) {
        router.replace('/login');
        return;
      }
      const { formateur } = JSON.parse(session);
      setUserName(formateur || '');
      useStore.getState().setFormateur(formateur || '');
      updateFormData({ formateur: formateur || '' });

      const lastVersion = await SecureStore.getItemAsync(LAST_VERSION_KEY);
      await SecureStore.setItemAsync(LAST_VERSION_KEY, APP_VERSION);

      setLoading(false);

      if (lastVersion && lastVersion !== APP_VERSION) {
        setTimeout(() => router.push('/patchnotes'), 300);
      }
    } catch (e) {
      router.replace('/login');
    }
  };

  const handleQuitter = () => {
    Alert.alert(
      'Quitter',
      "Voulez-vous quitter l'application ?",
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Quitter',
          style: 'destructive',
          onPress: async () => {
            await SecureStore.deleteItemAsync(SESSION_KEY);
            resetForm();
            setTimeout(() => BackHandler.exitApp(), 500);
          },
        },
      ]
    );
  };

  const handleNouvelleFiche = () => {
    resetForm();
    router.push('/form');
  };

  const handleArchives = () => {
    router.push('/archives');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e8b800" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Image
          source={require('../assets/images/icon.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.tagline}>{APP_TAGLINE}</Text>
        <TouchableOpacity style={styles.btnInfo} onPress={() => router.push('/patchnotes')}>
          <Text style={styles.btnInfoText}>ⓘ</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <Text style={styles.welcome}>Bonjour, <Text style={styles.welcomeName}>{userName}</Text></Text>

        <TouchableOpacity style={styles.btnMain} onPress={handleNouvelleFiche}>
          <Text style={styles.btnMainText}>➕  Nouvelle Fiche</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnSecondary} onPress={handleArchives}>
          <Text style={styles.btnSecondaryText}>📁  Fiches sauvegardées</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnLogout} onPress={handleQuitter}>
          <Text style={styles.btnLogoutText}>🚪  Quitter</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.version}>v{APP_VERSION}</Text>
      </View>
    </SafeAreaView>
  );
}

const BLUE = '#1a3a5c', GOLD = '#e8b800';
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  loadingContainer: { flex: 1, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  header: {
    backgroundColor: BLUE,
    paddingVertical: 30,
    paddingTop: 50,
    alignItems: 'center',
    position: 'relative',
  },
  logo: { width: 260, height: 260, marginBottom: 10 },
  tagline: { color: '#a8c4e0', fontSize: 13, fontStyle: 'italic', textAlign: 'center' },
  btnInfo: {
    position: 'absolute',
    top: 50, right: 16,
    width: 32, height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  btnInfoText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  body: {
    flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32,
  },
  welcome: { fontSize: 16, color: '#4a5568', marginBottom: 32 },
  welcomeName: { fontWeight: '800', color: BLUE },
  btnMain: {
    backgroundColor: BLUE, paddingVertical: 16,
    paddingHorizontal: 40, borderRadius: 12,
    width: '100%', alignItems: 'center', marginBottom: 12,
    shadowColor: BLUE, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
  },
  btnMainText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  btnSecondary: {
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: BLUE,
    paddingVertical: 14, paddingHorizontal: 40, borderRadius: 12,
    width: '100%', alignItems: 'center', marginBottom: 12,
  },
  btnSecondaryText: { color: BLUE, fontSize: 16, fontWeight: '600' },
  btnLogout: {
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#dde3ea',
    paddingVertical: 12, paddingHorizontal: 40, borderRadius: 12,
    width: '100%', alignItems: 'center', marginTop: 8,
  },
  btnLogoutText: { color: '#888', fontSize: 14 },
  footer: { paddingVertical: 16, alignItems: 'center' },
  version: { fontSize: 11, color: '#aaa', marginTop: 4 },
});