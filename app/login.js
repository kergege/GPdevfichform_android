import * as LocalAuthentication from 'expo-local-authentication';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { APP_NAME, APP_VERSION, SESSION_KEY } from '../constants';

const USERS_KEY = 'ivt_users';
const REMEMBER_KEY = 'ivt_remember';

export default function LoginScreen() {
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [rememberLogin, setRememberLogin] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('login');
  const [formateur, setFormateur] = useState('');

  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    setBiometricAvailable(compatible && enrolled);

    const remembered = await SecureStore.getItemAsync(REMEMBER_KEY);
    if (remembered) {
      const { login: savedLogin, rememberLogin: savedRemember } = JSON.parse(remembered);
      if (savedRemember) {
        setLogin(savedLogin || '');
        setRememberLogin(true);
      }
    }

    const session = await SecureStore.getItemAsync(SESSION_KEY);
    if (session) {
      router.replace('/');
      return;
    }
    setLoading(false);
  };

  const getUsers = async () => {
    const data = await SecureStore.getItemAsync(USERS_KEY);
    return data ? JSON.parse(data) : {};
  };

  const saveUsers = async (users) => {
    await SecureStore.setItemAsync(USERS_KEY, JSON.stringify(users));
  };

  const handleLogin = async () => {
    if (!login.trim() || !password.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir votre email et mot de passe.');
      return;
    }
    const users = await getUsers();
    const user = users[login.toLowerCase()];
    if (!user || user.password !== password) {
      Alert.alert('Erreur', 'Email ou mot de passe incorrect.');
      return;
    }
    await completeLogin(login, user.formateur);
  };

  const handleRegister = async () => {
    if (!login.trim() || !password.trim() || !formateur.trim()) {
      Alert.alert('Erreur', 'Tous les champs sont obligatoires.');
      return;
    }
    if (!login.toLowerCase().endsWith('@barkene.fr')) {
      Alert.alert('Email invalide', 'Seules les adresses p.nom@barkene.fr sont autorisées.');
      return;
    }
    const users = await getUsers();
    if (users[login.toLowerCase()]) {
      Alert.alert('Erreur', 'Ce compte existe déjà.');
      return;
    }
    users[login.toLowerCase()] = { password, formateur };
    await saveUsers(users);
    Alert.alert('✅ Compte créé', 'Vous pouvez maintenant vous connecter.');
    setMode('login');
  };

  const handleBiometric = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Identifiez-vous pour accéder à IVT Formation',
      fallbackLabel: 'Utiliser le mot de passe',
    });
    if (result.success) {
      const remembered = await SecureStore.getItemAsync(REMEMBER_KEY);
      if (remembered) {
        const { login: savedLogin } = JSON.parse(remembered);
        const users = await getUsers();
        const user = users[savedLogin?.toLowerCase()];
        if (user) {
          await completeLogin(savedLogin, user.formateur);
          return;
        }
      }
      Alert.alert('Info', 'Veuillez vous connecter une première fois avec email/mot de passe.');
    }
  };

  const completeLogin = async (userLogin, userFormateur) => {
    await SecureStore.setItemAsync(REMEMBER_KEY, JSON.stringify({
      login: userLogin,
      rememberLogin,
    }));
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify({
      login: userLogin,
      formateur: userFormateur,
    }));
    router.replace('/');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e8b800" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

          <View style={styles.logoBox}>
            <Image
              source={require('../assets/images/icon.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.appName}>{APP_NAME}</Text>
            <Text style={styles.version}>v{APP_VERSION}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {mode === 'login' ? '🔐 Connexion' : '📝 Créer un compte'}
            </Text>

            <Text style={styles.label}>Email professionnel</Text>
            <TextInput
              style={styles.input}
              value={login}
              onChangeText={setLogin}
              placeholder="p.nom@barkene.fr"
              placeholderTextColor="#bbb"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />

            <Text style={styles.label}>Mot de passe</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Votre mot de passe"
              placeholderTextColor="#bbb"
              secureTextEntry
            />

            {mode === 'register' && (
              <>
                <Text style={styles.label}>Nom complet (Formateur)</Text>
                <TextInput
                  style={styles.input}
                  value={formateur}
                  onChangeText={setFormateur}
                  placeholder="Prénom NOM"
                  placeholderTextColor="#bbb"
                />
              </>
            )}

            {mode === 'login' && (
              <View style={styles.rememberRow}>
                <Text style={styles.rememberLabel}>Mémoriser l'email</Text>
                <Switch
                  value={rememberLogin}
                  onValueChange={setRememberLogin}
                  trackColor={{ false: '#ddd', true: '#1a3a5c' }}
                  thumbColor={rememberLogin ? '#e8b800' : '#fff'}
                />
              </View>
            )}

            <TouchableOpacity
              style={styles.btnPrimary}
              onPress={mode === 'login' ? handleLogin : handleRegister}
            >
              <Text style={styles.btnPrimaryText}>
                {mode === 'login' ? '→  Se connecter' : '✅  Créer le compte'}
              </Text>
            </TouchableOpacity>

            {mode === 'login' && biometricAvailable && (
              <TouchableOpacity style={styles.btnBiometric} onPress={handleBiometric}>
                <Text style={styles.btnBiometricText}>👆  Connexion biométrique</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.btnSwitch}
              onPress={() => setMode(mode === 'login' ? 'register' : 'login')}
            >
              <Text style={styles.btnSwitchText}>
                {mode === 'login' ? 'Pas encore de compte ? Créer un compte' : 'Déjà un compte ? Se connecter'}
              </Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const BLUE = '#1a3a5c', GOLD = '#e8b800';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BLUE },
  loadingContainer: { flex: 1, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  container: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  logoBox: { alignItems: 'center', paddingTop: 40, paddingBottom: 30 },
  logo: { width: 220, height: 220, marginBottom: 12 },
  appName: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: 1 },
  version: { color: '#a8c4e0', fontSize: 12, marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 24 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: BLUE, marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '600', color: '#4a5568', marginBottom: 4 },
  input: {
    backgroundColor: '#f0f4f8', borderWidth: 1, borderColor: '#dde3ea',
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: '#222', marginBottom: 14,
  },
  rememberRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  rememberLabel: { fontSize: 14, color: '#4a5568' },
  btnPrimary: { backgroundColor: BLUE, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginBottom: 12 },
  btnPrimaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  btnBiometric: { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 12 },
  btnBiometricText: { color: BLUE, fontSize: 15, fontWeight: '700' },
  btnSwitch: { alignItems: 'center', paddingVertical: 8 },
  btnSwitchText: { color: '#888', fontSize: 13 },
});