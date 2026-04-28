import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function HomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>IVT</Text>
          <Text style={styles.logoSub}>SECURITY</Text>
        </View>
        <Text style={styles.tagline}>« Construisons ensemble votre sécurité »</Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.icon}>📋</Text>
        <Text style={styles.title}>Fiche de Formation</Text>
        <Text style={styles.subtitle}>DOC.REA.001 – Version 2</Text>
        <Text style={styles.desc}>
          Remplissez la fiche, collectez les signatures et téléchargez le PDF.
        </Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Form')}>
          <Text style={styles.btnText}>➕  Nouvelle Fiche</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Rouen · Paris · Lyon · Toulouse</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  header: { backgroundColor: '#1a3a5c', paddingVertical: 32, alignItems: 'center' },
  logoBox: { backgroundColor: '#e8b800', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 6, marginBottom: 12 },
  logoText: { color: '#1a3a5c', fontSize: 28, fontWeight: '900', letterSpacing: 4, textAlign: 'center' },
  logoSub: { color: '#1a3a5c', fontSize: 11, fontWeight: '700', letterSpacing: 3, textAlign: 'center' },
  tagline: { color: '#a8c4e0', fontSize: 13, fontStyle: 'italic' },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  icon: { fontSize: 60, marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '800', color: '#1a3a5c', marginBottom: 4 },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 20 },
  desc: { fontSize: 15, color: '#4a5568', textAlign: 'center', lineHeight: 22, marginBottom: 40 },
  btn: { backgroundColor: '#1a3a5c', paddingVertical: 16, paddingHorizontal: 40, borderRadius: 12 },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  footer: { paddingVertical: 16, alignItems: 'center' },
  footerText: { fontSize: 11, color: '#888' },
});