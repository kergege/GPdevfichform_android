import * as FileSystem from 'expo-file-system/legacy';
import { deleteAsync, documentDirectory, getInfoAsync, makeDirectoryAsync, readDirectoryAsync } from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const ARCHIVES_DIR = documentDirectory + 'archives/';

export default function ArchivesScreen() {
  const router = useRouter();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadArchives();
  }, []);

  const loadArchives = async () => {
    try {
      const dirInfo = await getInfoAsync(ARCHIVES_DIR);
      if (!dirInfo.exists) {
        await makeDirectoryAsync(ARCHIVES_DIR, { intermediates: true });
      }
      const fileList = await readDirectoryAsync(ARCHIVES_DIR);
      const pdfFiles = fileList
        .filter(f => f.endsWith('.pdf'))
        .sort((a, b) => b.localeCompare(a));
      setFiles(pdfFiles);
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  };

  const openFile = async (fileName) => {
    const uri = ARCHIVES_DIR + fileName;
    try {
      // Tente d'ouvrir avec l'intent VIEW d'Android
      const cUri = await FileSystem.getContentUriAsync(uri);
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: cUri,
        flags: 1,
        type: 'application/pdf',
      });
    } catch (e) {
      // Fallback vers sharing si échec
      try {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Ouvrir avec...',
          UTI: 'com.adobe.pdf',
        });
      } catch (e2) {
        Alert.alert('Erreur', 'Aucune application PDF trouvée sur cet appareil.');
      }
    }
  };

  const shareFile = async (fileName) => {
    const uri = ARCHIVES_DIR + fileName;
    try {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Partager ' + formatFileName(fileName),
        UTI: 'com.adobe.pdf',
      });
    } catch (e) {
      Alert.alert('Erreur partage', e.message);
    }
  };

  const deleteFile = (fileName) => {
    Alert.alert(
      'Supprimer',
      `Supprimer "${formatFileName(fileName)}" ?`,
      [
        { text: 'Annuler' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            await deleteAsync(ARCHIVES_DIR + fileName);
            loadArchives();
          },
        },
      ]
    );
  };

  const formatFileName = (name) => {
    return name.replace('.pdf', '').replace(/_/g, ' ');
  };

  const formatDate = (name) => {
    const match = name.match(/(\d{4})(\d{2})(\d{2})\.pdf$/);
    if (match) return `${match[3]}/${match[2]}/${match[1]}`;
    return '';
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
      {files.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📂</Text>
          <Text style={styles.emptyText}>Aucune fiche sauvegardée</Text>
          <Text style={styles.emptyHint}>Les fiches générées apparaîtront ici</Text>
          <TouchableOpacity style={styles.btnBack} onPress={() => router.back()}>
            <Text style={styles.btnBackText}>← Retour</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={files}
          keyExtractor={item => item}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.count}>
              {files.length} fiche{files.length > 1 ? 's' : ''} sauvegardée{files.length > 1 ? 's' : ''}
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.fileCard}>
              <View style={styles.fileInfo}>
                <Text style={styles.fileIcon}>📄</Text>
                <View style={styles.fileDetails}>
                  <Text style={styles.fileName} numberOfLines={2}>{formatFileName(item)}</Text>
                  <Text style={styles.fileDate}>{formatDate(item)}</Text>
                </View>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity style={styles.btnAction} onPress={() => openFile(item)}>
                  <Text style={styles.btnActionIcon}>📖</Text>
                  <Text style={styles.btnLabel}>Ouvrir</Text>
                </TouchableOpacity>

                <View style={styles.separator} />

                <TouchableOpacity style={styles.btnAction} onPress={() => shareFile(item)}>
                  <Text style={styles.btnActionIcon}>↗️</Text>
                  <Text style={styles.btnLabel}>Partager</Text>
                </TouchableOpacity>

                <View style={styles.separator} />

                <TouchableOpacity style={styles.btnAction} onPress={() => deleteFile(item)}>
                  <Text style={styles.btnActionIcon}>🗑</Text>
                  <Text style={[styles.btnLabel, { color: '#c0392b' }]}>Suppr.</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const BLUE = '#1a3a5c';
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
  fileCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  fileInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  fileIcon: { fontSize: 28, marginRight: 12 },
  fileDetails: { flex: 1 },
  fileName: { fontSize: 13, fontWeight: '600', color: BLUE, marginBottom: 3 },
  fileDate: { fontSize: 12, color: '#888' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f0f4f8',
    paddingTop: 10,
  },
  btnAction: { alignItems: 'center', paddingHorizontal: 16, paddingVertical: 4 },
  btnActionIcon: { fontSize: 22, marginBottom: 2 },
  btnLabel: { fontSize: 11, color: '#555', fontWeight: '600' },
  separator: { width: 1, height: 30, backgroundColor: '#f0f4f8' },
});