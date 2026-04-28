import { useRef } from 'react';
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import SignatureCanvas from 'react-native-signature-canvas';

export default function SignatureScreen({ navigation, route }) {
  const { participantIndex, type, nom } = route.params;
  const sigRef = useRef(null);
  const isFormateur = type === 'formateur';
  const label = isFormateur ? `Formateur : ${nom || '...'}` : `Participant ${participantIndex + 1} : ${nom || '...'}`;

  const handleOK = (signature) => {
    if (!signature || signature === 'data:image/png;base64,') {
      Alert.alert('Vide', 'Veuillez signer avant de valider.');
      return;
    }
    const key = isFormateur ? 'formateur' : `participant_${participantIndex}`;
    navigation.navigate('Form', { _signatureKey: key, _signatureData: signature });
  };

  const webStyle = `
    .m-signature-pad { box-shadow: none; border: none; }
    .m-signature-pad--body { border: none; }
    .m-signature-pad--footer { display: none; }
    body, html { width: 100%; height: 100%; margin: 0; padding: 0; background: #fff; }
  `;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.headerLabel}>{label}</Text>
        <Text style={styles.headerHint}>Signez dans le cadre avec votre doigt</Text>
      </View>

      <View style={styles.padContainer}>
        <SignatureCanvas
          ref={sigRef}
          onOK={handleOK}
          onEmpty={() => Alert.alert('Vide', 'Veuillez tracer votre signature.')}
          webStyle={webStyle}
          backgroundColor="white"
          penColor="#1a3a5c"
          minWidth={2}
          maxWidth={4}
          style={{ flex: 1 }}
        />
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.btnClear} onPress={() => sigRef.current?.clearSignature()}>
          <Text style={styles.btnClearText}>🗑  Effacer</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnConfirm} onPress={() => sigRef.current?.readSignature()}>
          <Text style={styles.btnConfirmText}>✅  Valider</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.btnCancel} onPress={() => navigation.goBack()}>
        <Text style={styles.btnCancelText}>Annuler</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const BLUE = '#1a3a5c';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f0f4f8' },
  header: { backgroundColor: BLUE, paddingVertical: 16, paddingHorizontal: 20 },
  headerLabel: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  headerHint: { color: '#a8c4e0', fontSize: 12 },
  padContainer: { flex: 1, margin: 16, borderWidth: 2, borderColor: '#dde3ea', borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff' },
  actions: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 8, gap: 12 },
  btnClear: { flex: 1, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#dde3ea', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnClearText: { color: '#666', fontSize: 15, fontWeight: '600' },
  btnConfirm: { flex: 2, backgroundColor: BLUE, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnConfirmText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  btnCancel: { alignItems: 'center', paddingVertical: 12, marginBottom: 8 },
  btnCancelText: { color: '#888', fontSize: 14 },
});