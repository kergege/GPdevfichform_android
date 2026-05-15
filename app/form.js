import { deleteAsync, documentDirectory, getInfoAsync, makeDirectoryAsync, writeAsStringAsync } from 'expo-file-system/legacy';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { AppState, Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useStore } from '../store';

const PENDING_DIR = documentDirectory + 'pending/';
const AUTOSAVE_FILE = PENDING_DIR + 'autosave.json';

const SYSTEMES = ['Intrusion', 'Vidéosurveillance', 'Incendie', "Contrôle d'accès", 'Autres'];

export default function FormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { formData, signatures, updateFormData } = useStore();
  const appStateRef = useRef(AppState.currentState);

  const autoSave = useCallback(async () => {
    try {
      const { formData: fd, signatures: sigs } = useStore.getState();
      const dirInfo = await getInfoAsync(PENDING_DIR);
      if (!dirInfo.exists) await makeDirectoryAsync(PENDING_DIR, { intermediates: true });
      const data = { id: 'autosave', isAutosave: true, savedAt: new Date().toISOString(), formData: fd, signatures: sigs };
      await writeAsStringAsync(AUTOSAVE_FILE, JSON.stringify(data));
    } catch {}
  }, []);

  // Sauvegarde dès qu'un champ change (debounce 2s)
  useEffect(() => {
    const timer = setTimeout(autoSave, 2000);
    return () => clearTimeout(timer);
  }, [formData, autoSave]);

  // Sauvegarde périodique toutes les 30s
  useEffect(() => {
    const interval = setInterval(autoSave, 30000);
    return () => clearInterval(interval);
  }, [autoSave]);

  // Sauvegarde immédiate quand l'app passe en arrière-plan (veille)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (appStateRef.current === 'active' && nextState.match(/inactive|background/)) {
        autoSave();
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [autoSave]);

  const savePending = async () => {
    try {
      const dirInfo = await getInfoAsync(PENDING_DIR);
      if (!dirInfo.exists) await makeDirectoryAsync(PENDING_DIR, { intermediates: true });
      const id = Date.now().toString();
      const data = { id, savedAt: new Date().toISOString(), formData, signatures };
      await writeAsStringAsync(PENDING_DIR + id + '.json', JSON.stringify(data));
      Alert.alert('Sauvegardé', 'La fiche est enregistrée en attente de signature.', [
        { text: 'OK', onPress: () => router.replace('/') },
      ]);
    } catch (e) {
      Alert.alert('Erreur', e.message);
    }
  };

  const selectSysteme = (sys) => {
    updateFormData({ systemes: [sys] });
  };

  const updateNom = (i, nom) => {
    const participants = [...formData.participants];
    participants[i] = { ...participants[i], nom };
    updateFormData({ participants });
  };

  const handleGenerate = () => {
    if (!formData.site || !formData.client) { Alert.alert('Requis', 'Site et client obligatoires.'); return; }
    if (!formData.participants.some(p => p.nom.trim())) { Alert.alert('Requis', 'Au moins un participant.'); return; }
    router.push('/preview');
  };

  const filledCount = formData.participants.filter(p => p.nom.trim()).length;
  const signedCount = Object.keys(signatures).filter(k => k.startsWith('participant_')).length;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        <SectionTitle label="Informations Chantier" />
        <Field label="Site *" value={formData.site} onChangeText={v => updateFormData({ site: v })} placeholder="Nom du site" />
        <Field label="Client *" value={formData.client} onChangeText={v => updateFormData({ client: v })} placeholder="Nom du client" />
        <Field label="Adresse" value={formData.adresse} onChangeText={v => updateFormData({ adresse: v })} placeholder="Adresse complète" multiline />
        <Field label="N° de Chantier" value={formData.numeroChantier} onChangeText={v => updateFormData({ numeroChantier: v })} placeholder="Ex : 2024-001" />

        <SectionTitle label="Système" />
        <View style={styles.checkGrid}>
          {SYSTEMES.map(sys => (
            <TouchableOpacity key={sys} style={[styles.checkItem, formData.systemes.includes(sys) && styles.checkItemActive]} onPress={() => selectSysteme(sys)}>
              <View style={[styles.radio, formData.systemes.includes(sys) && styles.radioActive]}>
                {formData.systemes.includes(sys) && <View style={styles.radioDot} />}
              </View>
              <Text style={[styles.checkLabel, formData.systemes.includes(sys) && styles.checkLabelActive]}>{sys}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {formData.systemes.includes('Autres') && (
          <Field label="Préciser le système (20 car. max)" value={formData.autresSysteme} onChangeText={v => updateFormData({ autresSysteme: v.slice(0, 20) })} placeholder="Décrivez le système..." maxLength={20} />
        )}

        <SectionTitle label={`Participants (${filledCount} renseignés · ${signedCount} signés)`} />
        {formData.participants.map((p, i) => (
          <View key={i} style={styles.participantRow}>
            <View style={styles.participantNomBox}>
              <Text style={styles.participantNum}>{i + 1}</Text>
              <TextInput
                style={styles.participantInput}
                value={p.nom}
                onChangeText={v => updateNom(i, v)}
                placeholder={`Participant ${i + 1}`}
                placeholderTextColor="#bbb"
              />
            </View>
            <TouchableOpacity
              style={[styles.signBtn, signatures[`participant_${i}`] && styles.signBtnDone, !p.nom.trim() && styles.signBtnDisabled]}
              onPress={() => p.nom.trim() && router.push({ pathname: '/signature', params: { participantIndex: i, type: 'participant', nom: p.nom } })}
              disabled={!p.nom.trim()}
            >
              <Text style={styles.signBtnText}>{signatures[`participant_${i}`] ? '✅' : '✍️'}</Text>
            </TouchableOpacity>
          </View>
        ))}

        <SectionTitle label="Formateur" />
        <Field label="Date" value={formData.date} onChangeText={v => updateFormData({ date: v })} placeholder="JJ/MM/AAAA" />
        <Field label="Nom du formateur" value={formData.formateur} onChangeText={v => updateFormData({ formateur: v })} placeholder="Nom et prénom" />

        <TouchableOpacity
          style={[styles.formateurBtn, signatures['formateur'] && styles.formateurBtnDone]}
          onPress={() => router.push({ pathname: '/signature', params: { participantIndex: -1, type: 'formateur', nom: formData.formateur } })}
        >
          <Text style={styles.formateurBtnText}>{signatures['formateur'] ? '✅  Signature enregistrée' : '✍️  Signer en tant que formateur'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.generateBtn} onPress={handleGenerate}>
          <Text style={styles.generateBtnText}>📄  Générer le PDF</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.pendingBtn} onPress={savePending}>
          <Text style={styles.pendingBtnText}>💾  Sauvegarder en attente de signature</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.resetBtn} onPress={() => Alert.alert('Réinitialiser', 'Effacer tout le formulaire ?', [{ text: 'Annuler' }, { text: 'Oui', onPress: async () => { try { await deleteAsync(AUTOSAVE_FILE); } catch {} router.replace('/'); } }])}>
          <Text style={styles.resetBtnText}>🗑  Nouveau formulaire</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionTitle({ label }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionBar} />
      <Text style={styles.sectionTitle}>{label}</Text>
    </View>
  );
}

function Field({ label, value, onChangeText, placeholder, multiline, maxLength }) {
  return (
    <View style={styles.fieldBox}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput 
        style={[styles.fieldInput, multiline && { minHeight: 72, textAlignVertical: 'top' }]} 
        value={value} 
        onChangeText={onChangeText} 
        placeholder={placeholder} 
        placeholderTextColor="#bbb" 
        multiline={multiline}
        maxLength={maxLength}
      />
    </View>
  );
}

const BLUE = '#1a3a5c', GOLD = '#e8b800', GREEN = '#1a7a4a';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f0f4f8' },
  container: { padding: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  sectionBar: { width: 4, height: 20, backgroundColor: GOLD, borderRadius: 2, marginRight: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: BLUE, letterSpacing: 0.5, textTransform: 'uppercase' },
  fieldBox: { marginBottom: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#4a5568', marginBottom: 4 },
  fieldInput: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dde3ea', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: '#222' },
  checkGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  checkItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#dde3ea', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  checkItemActive: { borderColor: BLUE, backgroundColor: '#e8f0f8' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#ccc', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  radioActive: { borderColor: BLUE },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: BLUE },
  checkLabel: { fontSize: 13, color: '#555', fontWeight: '500' },
  checkLabelActive: { color: BLUE, fontWeight: '700' },
  participantRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  participantNomBox: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#dde3ea', borderRadius: 10, paddingLeft: 12, marginRight: 8 },
  participantNum: { fontSize: 11, color: '#aaa', width: 20, fontWeight: '600' },
  participantInput: { flex: 1, fontSize: 14, color: '#222', paddingVertical: 10 },
  signBtn: { width: 46, height: 46, borderRadius: 10, backgroundColor: '#eef1f5', borderWidth: 1, borderColor: '#dde3ea', alignItems: 'center', justifyContent: 'center' },
  signBtnDone: { backgroundColor: '#e6f4ed', borderColor: GREEN },
  signBtnDisabled: { opacity: 0.4 },
  signBtnText: { fontSize: 20 },
  formateurBtn: { backgroundColor: BLUE, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8, marginBottom: 8 },
  formateurBtnDone: { backgroundColor: GREEN },
  formateurBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  generateBtn: { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 24 },
  generateBtnText: { color: '#1a3a5c', fontSize: 17, fontWeight: '800' },
  pendingBtn: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: BLUE, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 10 },
  pendingBtnText: { color: BLUE, fontSize: 14, fontWeight: '600' },
  resetBtn: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dde3ea', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  resetBtnText: { color: '#888', fontSize: 14 },
});