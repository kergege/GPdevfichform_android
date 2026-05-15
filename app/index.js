import { cacheDirectory, deleteAsync, documentDirectory, getInfoAsync, readAsStringAsync, readDirectoryAsync, writeAsStringAsync } from 'expo-file-system/legacy';
import { useFocusEffect, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as Sharing from 'expo-sharing';
import { ActivityIndicator, Alert, AppState, BackHandler, Image, Linking, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { clearCrashLog, readCrashLog } from '../src/crashLogger';

const GITHUB_RELEASES_API = 'https://api.github.com/repos/kergege/GPdevfichform_android/releases/latest';

const isNewerVersion = (latest, current) => {
  const parse = v => v.split('.').map(Number);
  const [lMaj, lMin, lPatch] = parse(latest);
  const [cMaj, cMin, cPatch] = parse(current);
  if (lMaj !== cMaj) return lMaj > cMaj;
  if (lMin !== cMin) return lMin > cMin;
  return lPatch > cPatch;
};
import { APP_TAGLINE, APP_VERSION, LAST_VERSION_KEY, SESSION_KEY } from '../constants';
import { useStore } from '../store';

export default function HomeScreen() {
  const router = useRouter();
  const { updateFormData, resetForm, setFormData, setSignatures } = useStore();
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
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

      checkForUpdate();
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

  const loadPendingCount = async () => {
    try {
      const dir = documentDirectory + 'pending/';
      const dirInfo = await getInfoAsync(dir);
      if (!dirInfo.exists) { setPendingCount(0); return; }
      const files = await readDirectoryAsync(dir);
      setPendingCount(files.filter(f => f.endsWith('.json')).length);
    } catch {
      setPendingCount(0);
    }
  };

  useFocusEffect(useCallback(() => { loadPendingCount(); }, []));

  const checkForUpdate = async () => {
    try {
      const response = await fetch(GITHUB_RELEASES_API);
      if (!response.ok) return;
      const data = await response.json();
      const latestTag = data.tag_name?.replace(/^v/, '');
      if (latestTag && isNewerVersion(latestTag, APP_VERSION)) {
        const apkUrl = data.assets?.find(a => a.name.endsWith('.apk'))?.browser_download_url;
        Alert.alert(
          '🆕 Mise à jour disponible',
          `Version ${latestTag} disponible\nVersion actuelle : ${APP_VERSION}`,
          [
            { text: 'Plus tard', style: 'cancel' },
            { text: 'Télécharger', onPress: () => Linking.openURL(apkUrl || data.html_url) },
          ]
        );
      }
    } catch {
      // Silencieux si hors ligne ou erreur réseau
    }
  };

  const handleNouvelleFiche = async () => {
    const autosaveFile = documentDirectory + 'pending/autosave.json';
    try {
      const info = await getInfoAsync(autosaveFile);
      if (info.exists) {
        Alert.alert(
          '🔄 Fiche en cours trouvée',
          'Une fiche était en cours d\'édition. Voulez-vous la reprendre ?',
          [
            { text: 'Nouvelle fiche', onPress: async () => {
                try { await deleteAsync(autosaveFile); } catch {}
                resetForm();
                router.push('/form');
              }
            },
            { text: 'Reprendre', onPress: async () => {
                try {
                  const raw = await readAsStringAsync(autosaveFile);
                  const data = JSON.parse(raw);
                  setFormData(data.formData);
                  setSignatures(data.signatures || {});
                  await deleteAsync(autosaveFile);
                } catch {}
                router.push('/form');
              }
            },
          ]
        );
        return;
      }
    } catch {}
    resetForm();
    router.push('/form');
  };

  const handleSendLogs = async () => {
    const log = await readCrashLog();
    if (!log || log.trim() === '') {
      Alert.alert('Logs', 'Aucun crash enregistré. 👍');
      return;
    }
    Alert.alert(
      '📋 Crash logs',
      `${log.length} octets de logs disponibles.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Effacer', style: 'destructive', onPress: clearCrashLog },
        { text: 'Envoyer', onPress: async () => {
            try {
              const tempFile = cacheDirectory + 'crash_log.txt';
              await writeAsStringAsync(tempFile, log);
              await Sharing.shareAsync(tempFile, {
                mimeType: 'text/plain',
                dialogTitle: 'Envoyer les logs à g.panvert@barkene.fr',
              });
            } catch (e) { Alert.alert('Erreur', e.message); }
          }
        },
      ]
    );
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

      <View style={styles.testBanner}>
        <Text style={styles.testBannerText}>⚠️  Version test — non officielle</Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.welcome}>Bonjour, <Text style={styles.welcomeName}>{userName}</Text></Text>

        <TouchableOpacity style={styles.btnMain} onPress={handleNouvelleFiche}>
          <Text style={styles.btnMainText}>➕  Nouvelle Fiche</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnPending} onPress={() => router.push('/pending')}>
          <View style={styles.btnPendingInner}>
            <Text style={styles.btnPendingText}>⏳  Fiches en attente de signature</Text>
            {pendingCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{pendingCount}</Text>
              </View>
            )}
          </View>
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
        <TouchableOpacity onPress={handleSendLogs}>
          <Text style={styles.logsBtn}>📋 Envoyer logs crash</Text>
        </TouchableOpacity>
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
  btnPending: {
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: GOLD,
    paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12,
    width: '100%', marginBottom: 12,
  },
  btnPendingInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnPendingText: { color: BLUE, fontSize: 15, fontWeight: '600' },
  badge: {
    backgroundColor: GOLD, borderRadius: 10, minWidth: 20, height: 20,
    alignItems: 'center', justifyContent: 'center', marginLeft: 8, paddingHorizontal: 5,
  },
  badgeText: { color: BLUE, fontSize: 11, fontWeight: '800' },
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
  testBanner: {
    backgroundColor: '#fff3cd', borderBottomWidth: 1, borderBottomColor: '#f0c040',
    paddingVertical: 6, alignItems: 'center',
  },
  testBannerText: { fontSize: 12, fontWeight: '700', color: '#856404' },
  footer: { paddingVertical: 12, alignItems: 'center' },
  version: { fontSize: 11, color: '#aaa', marginBottom: 4 },
  logsBtn: { fontSize: 11, color: '#bbb', textDecorationLine: 'underline' },
});