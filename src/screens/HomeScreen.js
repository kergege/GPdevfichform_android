import React, { useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const SYSTEMES = ['Intrusion', 'Vidéosurveillance', 'Incendie', 'Contrôle d\'accès', 'Autres'];

export default function FormScreen({ navigation }) {
  const [formData, setFormData] = useState({
    site: '', client: '', adresse: '', numeroChantier: '',
    systemes: [], autresSysteme: '', date: new Date().toLocaleDateString('fr-FR'),
    formateur: '',
    participants: Array.from({ length: 15 }, () => ({ nom: '', signatureData: '' })),
    formateurSignature: '',
  });
  const [signatures, setSignatures] = useState({});

  React.useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      const params = navigation.getState()?.routes?.find(r => r.name === 'Form')?.params;
      if (params?._signatureKey && params?._signatureData) {
        setSignatures(prev => ({ ...prev, [params._signatureKey]: params._signatureData }));
        navigation.setParams({ _signatureKey: null, _signatureData: null });
      }
    });
    return unsubscribe;
  }, [navigation]);

  const toggleSysteme = (sys) => {
    setFormData(prev => ({
      ...prev,
      systemes: prev.systemes.includes(sys) ? prev.systemes.filter(s => s !== sys) : [...prev.systemes, sys],
    }));
  };

  const updateNom = (i, nom) => {
    setFormData(prev => {
      const p = [...prev.participants];
      p[i] = { ...p[i], nom };
      return { ...prev, participants: p };
    });
  };

  const handleGenerate = () => {
    if (!formData.site || !formData.client) { Alert.alert('Requis', 'Site et client obligatoires.'); return; }
    if (!formData.participants.some(p => p.nom.trim())) { Alert.alert('Requis', 'Au moins un participant.'); return; }
    navigation.navigate('Preview', { formData, signatures });
  };

  const filledCount = formData.participants.filter(p => p.nom.trim()).length;
  const signedCount = Object.keys(signatures).filter(k => k.startsWith('participant_')).length;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        <SectionTitle label="Informations Chantier" />
        <Field label="Site *" value={formData.site} onChangeText={v => setFormData(f => ({ ...f, site: v }))} placeholder="Nom du site" />
        <Field label="Client *" value={formData.client} onChangeText={v => setFormData(f => ({ ...f, client: v }))} placeholder="Nom du client" />
        <Field label="Adresse" value={formData.adresse} onChangeText={v => setFormData(f => ({ ...f, adresse: v }))} placeholder="Adresse complète" multiline />
        <Field label="N° de Chantier" value={formData.numeroChantier} onChangeText={v => setFormData(f => ({ ...f, numeroChantier: v }))} placeholder="Ex : 2024-001" />

        <SectionTitle label="Système" />
        <View style={styles.checkGrid}>
          {SYSTEMES.map(sys => (
            <TouchableOpacity key={sys} style={[styles.checkItem, formData.systemes.includes(sys) && styles.checkItemActive]} onPress={() => toggleSysteme(sys)}>
              <View style={[styles.checkbox, formData.systemes.includes(sys) && styles.checkboxActive]}>
                {formData.systemes.includes(sys) && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={[styles.checkLabel, formData.systemes.includes(sys) && styles.checkLabelActive]}>{sys}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {formData.systemes.includes('Autres') && (
          <Field label="Préciser" value={formData.autresSysteme} onChangeText={v => setFormData(f => ({ ...f, autresSysteme: v }))} placeholder="Décrivez..." />
        )}

        <SectionTitle label={`Participants (${filledCount} renseignés · ${signedCount} signés)`} />
        {formData.participants.map((p, i) => (
          <View key={i} style={styles.participantRow}>
            <View style={styles.participantNomBox}>
              <Text style={styles.participantNum}>{i + 1}</Text>
              <TextInput style={styles.participantInput} value={p.nom} onChangeText={v => updateNom(i, v)} placeholder={`Participant ${i + 1}`} placeholderTextColor="#bbb" />
            </View>
            <TouchableOpacity
              style={[styles.signBtn, signatures[`participant_${i}`] && styles.signBtnDone, !p.nom.trim() && styles.signBtnDisabled]}
              onPress={() => p.nom.trim() && navigation.navigate('Signature', { participantIndex: i, type: 'participant', nom: p.nom })}
              disabled={!p.nom.trim()}
            >
              <Text style={styles.signBtnText}>{signatures[`participant_${i}`] ? '✅' : '✍️'}</Text>
            </TouchableOpacity>
          </View>
        ))}

        <SectionTitle label="Formateur" />
        <Field label="Date" value={formData.date} onChangeText={v => setFormData(f => ({ ...f, date: v }))} placeholder="JJ/MM/AAAA" />
        <Field label="Nom du formateur" value={formData.formateur} onChangeText={v => setFormData(f => ({ ...f, formateur: v }))} placeholder="Nom et prénom" />

        <TouchableOpacity style={[styles.formateurBtn, signatures['formateur'] && styles.formateurBtnDone]} onPress={() => navigation.navigate('Signature', { participantIndex: -1, type: 'formateur', nom: formData.formateur })}>
          <Text style={styles.formateurBtnText}>{signatures['formateur'] ? '✅  Signature formateur enregistrée' : '✍️  Signer en tant que formateur'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.generateBtn} onPress={handleGenerate}>
          <Text style={styles.generateBtnText}>📄  Générer le PDF</Text>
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

function Field({ label, value, onChangeText, placeholder, multiline }) {
  return (
    <View style={styles.fieldBox}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput style={[styles.fieldInput, multiline && { minHeight: 72, textAlignVertical: 'top' }]} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#bbb" multiline={multiline} />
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
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: '#ccc', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  checkboxActive: { borderColor: BLUE, backgroundColor: BLUE },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: '900' },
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
});