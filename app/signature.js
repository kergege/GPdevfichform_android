import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Dimensions, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useStore } from '../store';

const { width, height } = Dimensions.get('window');

const HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  html, body { width:100%; height:100%; overflow:hidden; background:#fff; }
  canvas { display:block; width:100%; height:100%; touch-action:none; cursor:crosshair; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let drawing = false;
  let hasDrawn = false;

  function resize() {
    const prev = ctx.getImageData(0, 0, canvas.width, canvas.height);
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.putImageData(prev, 0, 0);
    ctx.strokeStyle = '#1a3a5c';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  resize();
  window.addEventListener('resize', resize);

  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }

  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    drawing = true;
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  }, { passive: false });

  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    if (!drawing) return;
    hasDrawn = true;
    const p = getPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }, { passive: false });

  canvas.addEventListener('touchend', e => {
    e.preventDefault();
    drawing = false;
  }, { passive: false });

  window.clear = function() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawn = false;
  };

  window.getSignature = function() {
    if (!hasDrawn) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'empty' }));
      return;
    }
    const data = canvas.toDataURL('image/png');
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'signature', data }));
  };
</script>
</body>
</html>`;

export default function SignatureScreen() {
  const router = useRouter();
  const { participantIndex, type, nom } = useLocalSearchParams();
  const addSignature = useStore(state => state.addSignature);
  const webRef = useRef(null);
  const [signed, setSigned] = useState(false);
  const isFormateur = type === 'formateur';
  const label = isFormateur
    ? `Formateur : ${nom || '...'}`
    : `Participant ${parseInt(participantIndex) + 1} : ${nom || '...'}`;

  const handleMessage = (event) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'empty') {
        Alert.alert('Zone vide', 'Veuillez tracer votre signature.');
      } else if (msg.type === 'signature') {
        const key = isFormateur ? 'formateur' : `participant_${participantIndex}`;
        addSignature(key, msg.data);
        router.back();
      }
    } catch (e) {}
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header compact */}
      <View style={styles.header}>
        <Text style={styles.headerLabel}>{label}</Text>
        <Text style={styles.headerHint}>Signez dans le cadre ci-dessous</Text>
      </View>

      {/* Zone de signature — format paysage, hauteur réduite */}
      <View style={styles.padContainer}>
        {/* Ligne de base */}
        <View style={styles.baseline} />
        <WebView
          ref={webRef}
          source={{ html: HTML }}
          onMessage={handleMessage}
          scrollEnabled={false}
          bounces={false}
          style={styles.canvas}
          onTouchStart={() => setSigned(true)}
        />
      </View>

      {signed && (
        <View style={styles.signedBadge}>
          <Text style={styles.signedText}>✅ Signature tracée</Text>
        </View>
      )}

      {/* Boutons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.btnClear}
          onPress={() => {
            webRef.current?.injectJavaScript('window.clear(); true;');
            setSigned(false);
          }}
        >
          <Text style={styles.btnClearText}>🗑  Effacer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.btnConfirm}
          onPress={() => webRef.current?.injectJavaScript('window.getSignature(); true;')}
        >
          <Text style={styles.btnConfirmText}>✅  Valider</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.btnCancel} onPress={() => router.back()}>
        <Text style={styles.btnCancelText}>Annuler</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const BLUE = '#1a3a5c';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f0f4f8' },

  header: {
    backgroundColor: BLUE,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  headerLabel: { color: '#fff', fontSize: 15, fontWeight: '700' },
  headerHint: { color: '#a8c4e0', fontSize: 11, marginTop: 2 },

  padContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    height: 130, // hauteur réduite — format paysage naturel
    borderWidth: 2,
    borderColor: '#1a3a5c',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    position: 'relative',
  },
  baseline: {
    position: 'absolute',
    bottom: 40,
    left: 16,
    right: 16,
    height: 1,
    backgroundColor: '#dde3ea',
    zIndex: 10,
  },
  canvas: { flex: 1 },

  signedBadge: {
    backgroundColor: '#e6f4ed',
    paddingVertical: 6,
    alignItems: 'center',
    marginHorizontal: 16,
    borderRadius: 8,
    marginTop: 10,
  },
  signedText: { color: '#1a7a4a', fontWeight: '600', fontSize: 13 },

  actions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 16,
    gap: 12,
  },
  btnClear: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#dde3ea',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnClearText: { color: '#666', fontSize: 15, fontWeight: '600' },
  btnConfirm: {
    flex: 2,
    backgroundColor: BLUE,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnConfirmText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  btnCancel: { alignItems: 'center', paddingVertical: 14 },
  btnCancelText: { color: '#888', fontSize: 14 },
});