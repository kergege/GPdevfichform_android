import { deleteAsync, documentDirectory, getInfoAsync, makeDirectoryAsync, readAsStringAsync, readDirectoryAsync } from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useStore } from '../store';

const PENDING_DIR = documentDirectory + 'pending/';

export default function PendingScreen() {
  const router = useRouter();
  const { setFormData, setSignatures } = useStore();
  const [fiches, setFiches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFiches();
  }, []);

  const loadFiches = async () => {
    try {
      const dirInfo = await getInfoAsync(PENDING_DIR);
      if (!dirInfo.exists) {
        await makeDirectoryAsync(PENDING_DIR, { intermediates: true });
        setFiches([]);
        return;
      }
      const files = await readDirectoryAsync(PENDING_DIR);
      const jsonFiles = files.filter(f => f.endsWith('.json')).sort((a, b) => b.localeCompare(a));
      const parsed = await Promise.all(
        jsonFiles.map(async (f) => {
          try {
            const raw = await readAsStringAsync(PENDING_DIR + f);
            return { fileName: f, ...JSON.parse(raw) };
          } catch {
            return null;
          }
        })
      );
      setFiches(parsed.filter(Boolean));
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReprendre = async (fiche) => {
    try {
      setFormData(fiche.formData);
      setSignatures(fiche.signatures || {});
      await deleteAsync(PENDING_DIR + fiche.fileName);
      router.replace('/form');
    } catch (e) {
      Alert.alert('Erreur', e.message);
    }
  };

  const handleSupprimer = (fiche) => {
    Alert.alert(
      'Supprimer',
      `Supprimer la fiche "${fiche.formData?.site || 'Sans titre'}" ?`,
      [
        { text: 'Annuler' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            await deleteAsync(PENDING_DIR + fiche.fileName);
            loadFiches();
          },
        },
      ]
    );
  };

  const formatDate = (isoString) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1a3a5c" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {fiches.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>⏳</Text>
          <Text style={styles.emptyText}>Aucune fiche en attente</Text>
          <Text style={styles.emptyHint}>Les fiches sauvegardées avant signature apparaîtront ici</Text>
          <TouchableOpacity style={styles.btnBack} onPress={() => router.back()}>
            <Text style={styles.btnBackText}>← Retour</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={fiches}
          keyExtractor={item => item.fileName}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.count}>
              {fiches.length} fiche{fiches.length > 1 ? 's' : ''} en attente de signature
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardIcon}>{item.isAutosave ? '🔄' : '⏳'}</Text>
                <View style={styles.cardInfo}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.cardSite} numberOfLines={1}>
                      {item.formData?.site || 'Sans titre'}{item.formData?.client ? ` — ${item.formData.client}` : ''}
                    </Text>
                    {item.isAutosave && (
                      <View style={styles.autosaveBadge}>
                        <Text style={styles.autosaveBadgeText}>AUTO</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.cardSysteme} numberOfLines={1}>
                    {item.formData?.systemes?.[0] || 'Système non défini'}
                  </Text>
                  <Text style={styles.cardDate}>{item.isAutosave ? 'Sauvegarde auto' : 'Sauvegardée'} le {formatDate(item.savedAt)}</Text>
                </View>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity style={styles.btnReprendre} onPress={() => handleReprendre(item)}>
                  <Text style={styles.btnReprendreText}>✏️  Reprendre</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnSupprimer} onPress={() => handleSupprimer(item)}>
                  <Text style={styles.btnSupprimerText}>🗑</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const BLUE = '#1a3a5c', GOLD = '#e8b800';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f0f4f8' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: { fontSize: 60, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '700', color: BLUE, marginBottom: 8 },
  emptyHint: { fontSize: 14, color: '#888', textAlign: 'center', marginBottom: 32 },
  btnBack: { backgroundColor: BLUE, paddingVertical: 12, paddingHorizontal: 32, borderRadius: 12 },
  btnBackText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  list: { padding: 16 },
  count: { fontSize: 13, color: '#888', marginBottom: 12, textAlign: 'center' },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    borderLeftWidth: 4, borderLeftColor: GOLD,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  autosaveBadge: { backgroundColor: '#e8f0f8', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 },
  autosaveBadgeText: { fontSize: 9, fontWeight: '800', color: '#1a3a5c' },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  cardIcon: { fontSize: 26, marginRight: 12, marginTop: 2 },
  cardInfo: { flex: 1 },
  cardSite: { fontSize: 14, fontWeight: '700', color: BLUE, marginBottom: 2 },
  cardSysteme: { fontSize: 13, color: '#555', marginBottom: 3 },
  cardDate: { fontSize: 11, color: '#aaa' },
  actions: { flexDirection: 'row', gap: 8 },
  btnReprendre: {
    flex: 1, backgroundColor: BLUE, borderRadius: 8,
    paddingVertical: 10, alignItems: 'center',
  },
  btnReprendreText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  btnSupprimer: {
    backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fca5a5',
    borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center',
  },
  btnSupprimerText: { fontSize: 18 },
});
