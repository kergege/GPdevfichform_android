import { cacheDirectory, copyAsync, deleteAsync, documentDirectory, getInfoAsync, makeDirectoryAsync, writeAsStringAsync } from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { fillAndSignPdf } from '../src/fillPdf';
import { useStore } from '../store';

const ARCHIVES_DIR = documentDirectory + 'archives/';

export default function PreviewScreen() {
  const router = useRouter();
  const { formData, signatures, resetForm, clearSignatures } = useStore();
  const [generating, setGenerating] = useState(false);
  const [pdfUri, setPdfUri] = useState(null);

  const filledParticipants = (formData.participants || []).filter(p => p.nom?.trim());
  const signedCount = Object.keys(signatures).filter(k => k.startsWith('participant_')).length;
  const hasFormateurSig = !!signatures['formateur'];

  const buildFileName = () => {
    const site = (formData.site || 'Site').replace(/\s+/g, '_');
    const systeme = (formData.systemes || [])
      .join('-')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '_') || 'Systeme';
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const jj = String(today.getDate()).padStart(2, '0');
    return `${site}_Formation_${systeme}_${yyyy}${mm}${jj}`;
  };

  const generatePDF = async () => {
    setGenerating(true);
    try {
      const base64Pdf = await fillAndSignPdf(formData, signatures);
      const fileName = buildFileName() + '.pdf';

      // Sauvegarder dans le cache pour partage
      const cacheUri = cacheDirectory + fileName;
      await writeAsStringAsync(cacheUri, base64Pdf, { encoding: 'base64' });

      // Sauvegarder dans les archives (permanent)
      const dirInfo = await getInfoAsync(ARCHIVES_DIR);
      if (!dirInfo.exists) {
        await makeDirectoryAsync(ARCHIVES_DIR, { intermediates: true });
      }
      const archiveUri = ARCHIVES_DIR + fileName;
      await copyAsync({ from: cacheUri, to: archiveUri });

      setPdfUri(cacheUri);

      // Effacer signatures et autosave après génération
      clearSignatures();
      try { await deleteAsync(documentDirectory + 'pending/autosave.json'); } catch {}

      Alert.alert('✅ PDF généré !', `${fileName}\n\nSauvegardé dans vos archives.`, [
        { text: 'Partager', onPress: () => sharePDF(cacheUri) },
        { text: 'OK', style: 'cancel' },
      ]);
    } catch (err) {
      Alert.alert('Erreur', err.message);
    } finally {
      setGenerating(false);
    }
  };

  const sharePDF = async (uri) => {
    try {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Fiche de Formation IVT',
        UTI: 'com.adobe.pdf',
      });
    } catch (err) {
      Alert.alert('Erreur partage', err.message);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📋 Récapitulatif</Text>
          <Row label="Site" value={formData.site || '—'} />
          <Row label="Client" value={formData.client || '—'} />
          <Row label="Système(s)" value={(formData.systemes || []).join(', ') || '—'} />
          <Row label="Date" value={formData.date || '—'} />
          <Row label="Formateur" value={formData.formateur || '—'} />
          <View style={styles.divider} />
          <Row label="Participants" value={`${filledParticipants.length} / 15`} />
          <Row label="Signatures participants" value={`${signedCount} / ${filledParticipants.length}`} highlight={signedCount < filledParticipants.length} />
          <Row label="Signature formateur" value={hasFormateurSig ? '✅ OK' : '⚠️ Manquante'} highlight={!hasFormateurSig} />
        </View>

        <TouchableOpacity
          style={[styles.btnGenerate, generating && { opacity: 0.7 }]}
          onPress={generatePDF}
          disabled={generating}
        >
          {generating
            ? <ActivityIndicator color="#1a3a5c" />
            : <Text style={styles.btnGenerateText}>📄  Générer le PDF officiel</Text>
          }
        </TouchableOpacity>

        {pdfUri && (
          <TouchableOpacity style={styles.btnShare} onPress={() => sharePDF(pdfUri)}>
            <Text style={styles.btnShareText}>↗  Partager à nouveau</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.btnEdit} onPress={() => router.back()}>
          <Text style={styles.btnEditText}>✏️  Modifier le formulaire</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnNew}
          onPress={() => {
            Alert.alert('Nouveau formulaire', 'Effacer et recommencer ?', [
              { text: 'Annuler' },
              { text: 'Oui', onPress: () => { resetForm(); router.replace('/form'); } },
            ]);
          }}
        >
          <Text style={styles.btnNewText}>➕  Nouveau formulaire</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, highlight }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, highlight && styles.rowValueWarn]}>{value}</Text>
    </View>
  );
}

const BLUE = '#1a3a5c', GOLD = '#e8b800';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f0f4f8' },
  container: { padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: BLUE, marginBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#f0f4f8' },
  rowLabel: { fontSize: 13, color: '#666', flex: 1 },
  rowValue: { fontSize: 13, color: '#222', fontWeight: '600', flex: 1, textAlign: 'right' },
  rowValueWarn: { color: '#c0392b' },
  divider: { height: 1, backgroundColor: '#dde3ea', marginVertical: 8 },
  btnGenerate: { backgroundColor: GOLD, borderRadius: 14, paddingVertical: 17, alignItems: 'center', marginBottom: 12 },
  btnGenerateText: { color: '#1a3a5c', fontSize: 17, fontWeight: '800' },
  btnShare: { backgroundColor: BLUE, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginBottom: 12 },
  btnShareText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  btnEdit: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#dde3ea', borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginBottom: 8 },
  btnEditText: { color: '#555', fontSize: 14, fontWeight: '600' },
  btnNew: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#dde3ea', borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  btnNewText: { color: '#888', fontSize: 14 },
});