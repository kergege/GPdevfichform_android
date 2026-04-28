import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function PreviewScreen({ navigation, route }) {
  const { formData, signatures } = route.params;
  const [generating, setGenerating] = useState(false);
  const [pdfUri, setPdfUri] = useState(null);

  const filledParticipants = formData.participants.filter(p => p.nom.trim());
  const signedCount = Object.keys(signatures).filter(k => k.startsWith('participant_')).length;
  const hasFormateurSig = !!signatures['formateur'];

  const buildHTML = () => {
    const checkbox = (checked) => checked
      ? '<span style="display:inline-block;width:14px;height:14px;border:2px solid #1a3a5c;background:#1a3a5c;text-align:center;line-height:12px;color:#fff;font-size:11px;border-radius:2px;">✓</span>'
      : '<span style="display:inline-block;width:14px;height:14px;border:2px solid #555;border-radius:2px;"></span>';

    const rows = formData.participants.map((p, i) => {
      const sig = signatures[`participant_${i}`];
      if (!p.nom && !sig) return '';
      return `<tr>
        <td style="padding:6px 10px;border-bottom:1px solid #e0e6ed;font-size:13px;">${p.nom || ''}</td>
        <td style="padding:4px 10px;border-bottom:1px solid #e0e6ed;text-align:center;">
          ${sig ? `<img src="${sig}" style="max-height:50px;max-width:180px;" />` : ''}
        </td>
      </tr>`;
    }).join('');

    const emptyRows = Array.from({ length: Math.max(0, 15 - filledParticipants.length) })
      .map(() => `<tr><td style="height:40px;border-bottom:1px solid #e0e6ed;"></td><td style="border-bottom:1px solid #e0e6ed;"></td></tr>`)
      .join('');

    const formateurSig = signatures['formateur'];

    return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"/>
    <style>
      * { box-sizing:border-box; margin:0; padding:0; }
      body { font-family:Arial,sans-serif; font-size:13px; color:#222; padding:20px 28px; }
      .header-top { display:flex; align-items:flex-start; margin-bottom:8px; }
      .logo-box { background:#e8b800; padding:8px 14px; margin-right:20px; border-radius:4px; text-align:center; }
      .logo-ivt { font-size:22px; font-weight:900; color:#1a3a5c; letter-spacing:3px; }
      .logo-sub { font-size:9px; font-weight:700; color:#1a3a5c; letter-spacing:2px; }
      .header-right { flex:1; font-size:11px; color:#444; line-height:1.5; }
      .title { text-align:center; font-size:24px; font-weight:bold; color:#1a3a5c; margin:16px 0 20px; border-bottom:2px solid #1a3a5c; padding-bottom:10px; }
      .info-line { margin-bottom:5px; }
      .info-label { font-weight:bold; color:#1a3a5c; }
      .systeme-row { display:flex; gap:20px; flex-wrap:wrap; margin-top:6px; align-items:center; }
      .systeme-item { display:flex; align-items:center; gap:5px; font-size:12px; }
      table { width:100%; border-collapse:collapse; border:2px solid #1a3a5c; margin:16px 0; }
      thead tr { background:#1a3a5c; }
      thead th { color:#fff; font-size:14px; padding:10px 14px; text-align:left; }
      tbody tr:nth-child(even) { background:#f5f8fb; }
      .footer-row { display:flex; justify-content:space-between; margin-top:16px; gap:20px; }
      .footer-label { font-weight:bold; color:#1a3a5c; margin-bottom:6px; }
      .sig-box { border:1px solid #ccc; border-radius:6px; min-height:70px; padding:6px; display:flex; align-items:center; justify-content:center; background:#fafafa; }
      .doc-footer { margin-top:30px; border-top:1px solid #dde3ea; padding-top:8px; font-size:9px; color:#888; text-align:center; line-height:1.6; }
      .doc-footer strong { color:#c0392b; }
    </style></head><body>
    <div class="header-top">
      <div class="logo-box"><div class="logo-ivt">IVT</div><div class="logo-sub">SECURITY</div></div>
      <div class="header-right">Vidéoprotection, Contrôle d'accès, Détection d'intrusion, Sonorisation, Interphonie<br/>Alarme Incendie, Automatisme<br/><em>« Construisons ensemble votre sécurité »</em></div>
    </div>
    <div class="title">Fiche de Formation</div>
    <p class="info-line"><span class="info-label">Site :</span> ${formData.site}</p>
    <p class="info-line"><span class="info-label">Client :</span> ${formData.client}</p>
    <p class="info-line"><span class="info-label">Adresse :</span> ${formData.adresse}</p>
    <p class="info-line"><span class="info-label">N° Chantier :</span> ${formData.numeroChantier}</p>
    <p class="info-line"><span class="info-label">Système :</span></p>
    <div class="systeme-row">
      ${['Intrusion','Vidéosurveillance','Incendie','Contrôle d\'accès','Autres'].map(s =>
        `<div class="systeme-item">${checkbox(formData.systemes.includes(s))} <span>${s}</span></div>`
      ).join('')}
    </div>
    <table>
      <thead><tr><th style="width:45%">Nom</th><th style="width:55%">Signature</th></tr></thead>
      <tbody>${rows}${emptyRows}</tbody>
    </table>
    <div class="footer-row">
      <div><div class="footer-label">Date :</div><div>${formData.date}</div></div>
      <div style="flex:1"><div class="footer-label">Formateur : ${formData.formateur}</div>
        <div class="sig-box">${formateurSig ? `<img src="${formateurSig}" style="max-height:60px;max-width:220px;"/>` : ''}</div>
      </div>
    </div>
    <div class="doc-footer">
      Adresse : Chemin Départemental N982, 76480 YAINVILLE | SIRET : 505 079 228 00035<br/>
      Tél : 02 35 37 76 46 | Mail : ivtsecurity@barkene.fr<br/>
      <strong>ROUEN – LENS – PARIS – RENNES – REIMS – METZ – BLOIS – BORDEAUX – LYON – AVIGNON – DIJON – TOULOUSE</strong><br/>
      DOC.REA.001 Version 2 30.03.2023
    </div>
    </body></html>`;
  };

  const generatePDF = async () => {
    setGenerating(true);
    try {
      const { uri } = await Print.printToFileAsync({ html: buildHTML(), base64: false });
      setPdfUri(uri);
      Alert.alert('✅ PDF généré !', 'Voulez-vous le partager ?', [
        { text: 'Partager', onPress: () => sharePDF(uri) },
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
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Fiche de Formation IVT' });
    } catch (err) {
      Alert.alert('Erreur partage', err.message);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📋 Récapitulatif</Text>
          <Row label="Site" value={formData.site} />
          <Row label="Client" value={formData.client} />
          <Row label="Système(s)" value={formData.systemes.join(', ') || '—'} />
          <Row label="Date" value={formData.date} />
          <Row label="Formateur" value={formData.formateur || '—'} />
          <View style={styles.divider} />
          <Row label="Participants" value={`${filledParticipants.length} / 15`} />
          <Row label="Signatures participants" value={`${signedCount} / ${filledParticipants.length}`} highlight={signedCount < filledParticipants.length} />
          <Row label="Signature formateur" value={hasFormateurSig ? '✅ OK' : '⚠️ Manquante'} highlight={!hasFormateurSig} />
        </View>

        <TouchableOpacity style={[styles.btnGenerate, generating && { opacity: 0.7 }]} onPress={generatePDF} disabled={generating}>
          {generating ? <ActivityIndicator color="#1a3a5c" /> : <Text style={styles.btnGenerateText}>📄  Télécharger le PDF</Text>}
        </TouchableOpacity>

        {pdfUri && (
          <TouchableOpacity style={styles.btnShare} onPress={() => sharePDF(pdfUri)}>
            <Text style={styles.btnShareText}>↗  Partager le PDF</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.btnEdit} onPress={() => navigation.goBack()}>
          <Text style={styles.btnEditText}>✏️  Modifier le formulaire</Text>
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

const BLUE = '#1a3a5c', GOLD = '#e8b800', GREEN = '#1a7a4a';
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
  btnEdit: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#dde3ea', borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  btnEditText: { color: '#555', fontSize: 14, fontWeight: '600' },
});