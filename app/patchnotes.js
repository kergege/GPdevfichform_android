import { useRouter } from 'expo-router';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { APP_VERSION } from '../constants';

const NOTES = [
  {
    version: '1.4.1',
    date: '15/05/2026',
    changes: [
      '🔗 Correctif : bouton "Télécharger" pointe désormais directement vers l\'APK',
    ],
  },
  {
    version: '1.4.0',
    date: '15/05/2026',
    changes: [
      '💾 Nouveau : sauvegarde automatique à chaque champ rempli (délai 2s)',
      '⏱️ Nouveau : sauvegarde automatique périodique toutes les 30 secondes',
      '😴 Correctif : sauvegarde immédiate lors du passage en veille (anti-perte de données)',
      '🔄 Nouveau : reprise automatique proposée si une fiche était en cours au démarrage',
      '📋 Nouveau : log des crashs avec bouton "Envoyer logs" dans le pied de page',
    ],
  },
  {
    version: '1.3.0',
    date: '28/04/2026',
    changes: [
      '💾 Nouveau : "Sauvegarder en attente de signature" depuis le formulaire',
      '⏳ Nouveau : écran "Fiches en attente de signature" accessible depuis l\'accueil',
      '🔢 Nouveau : badge sur l\'accueil indiquant le nombre de fiches en attente',
      '↩️ Nouveau : reprise d\'une fiche en attente avec données et signatures conservées',
      '⚠️ Nouveau : bandeau "Version test — non officielle" sur l\'écran d\'accueil',
    ],
  },
  {
    version: '1.2.3',
    date: '27/04/2026',
    changes: [
      '🔘 Correction : sélection unique du type de formation (une technologie = une feuille d\'émargement)',
    ],
  },
  {
    version: '1.2.2',
    date: '11/04/2026',
    changes: [
      '🔴 Correctif : positionnement du champ "Autres" dans le PDF',
      '✅ Correctif : nom du formateur auto-intégré depuis le compte',
      '📖 Correctif : ouverture des fiches sauvegardées',
      '📐 Amélioration : zones de signature et nom formateur recalibrées',
      '📋 Nouveau : patch notes accessible depuis l\'écran d\'accueil',
      '🚪 Nouveau : bouton "Quitter" remplace "Déconnexion"',
      '🔧 Nouveau : version centralisée dans constants.js',
    ],
  },
  {
    version: '1.2.1',
    date: '28/03/2026',
    changes: [
      '🔐 Email @barkene.fr obligatoire à la création de compte',
      '📧 Login = email professionnel (p.nom@barkene.fr)',
      '🖼️ Splash screen agrandi',
      '🐛 Correctif : bug "Nouvelle Fiche" corrigé',
      '🔄 Détection ancienne version à l\'installation',
      '📝 Champ libre pour système "Autres" (20 car. max)',
    ],
  },
  {
    version: '1.2',
    date: '20/03/2026',
    changes: [
      '🔐 Login / mot de passe',
      '👆 Authentification biométrique',
      '💾 Mémorisation du login',
      '👤 Nom du formateur auto-intégré depuis le compte',
      '📁 Archivage automatique des PDF générés',
      '🗂️ Écran "Fiches sauvegardées" avec Ouvrir / Partager / Supprimer',
      '🔒 Effacement automatique des signatures après génération',
      '🖼️ Nouveau logo IVT Security Groupe BARKENE',
    ],
  },
  {
    version: '1.1',
    date: '20/03/2026',
    changes: [
      '📄 Intégration du PDF officiel IVT Security (DOC.REA.001)',
      '✍️ Signatures participants et formateur intégrées dans le PDF',
      '📝 Nom de fichier automatique : Site_Formation_Systeme_AAAAMMJJ',
      '↗️ Partage via menu Android',
    ],
  },
  {
    version: '1.0',
    date: '19/03/2026',
    changes: [
      '🚀 Première version',
      '📋 Formulaire de base (Site, Client, Adresse, N° Chantier, Système)',
      '👥 Tableau 15 participants avec signatures tactiles',
      '📄 Génération PDF',
    ],
  },
];

export default function PatchNotesScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>

        <View style={styles.creditBox}>
          <Text style={styles.creditText}>Développée par G. PANVERT</Text>
          <Text style={styles.creditText}>avec l'aide de Claude.AI 🤖</Text>
        </View>

        {NOTES.map((note, idx) => (
          <View key={note.version} style={[styles.card, note.version === APP_VERSION && styles.cardCurrent]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardVersion}>v{note.version}</Text>
              {note.version === APP_VERSION && (
                <View style={styles.badgeCurrent}>
                  <Text style={styles.badgeText}>ACTUELLE</Text>
                </View>
              )}
              <Text style={styles.cardDate}>{note.date}</Text>
            </View>
            {note.changes.map((change, i) => (
              <Text key={i} style={styles.change}>{change}</Text>
            ))}
          </View>
        ))}

        <TouchableOpacity style={styles.btnBack} onPress={() => router.back()}>
          <Text style={styles.btnBackText}>← Retour</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const BLUE = '#1a3a5c', GOLD = '#e8b800';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f0f4f8' },
  container: { padding: 16, paddingBottom: 32 },
  creditBox: {
    backgroundColor: BLUE, borderRadius: 12,
    padding: 16, alignItems: 'center', marginBottom: 16,
  },
  creditText: { color: '#a8c4e0', fontSize: 13, fontStyle: 'italic' },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  cardCurrent: { borderWidth: 2, borderColor: GOLD },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 },
  cardVersion: { fontSize: 16, fontWeight: '800', color: BLUE },
  badgeCurrent: { backgroundColor: GOLD, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 10, fontWeight: '800', color: BLUE },
  cardDate: { fontSize: 11, color: '#aaa', marginLeft: 'auto' },
  change: { fontSize: 13, color: '#444', marginBottom: 4, lineHeight: 18 },
  btnBack: {
    backgroundColor: BLUE, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', marginTop: 8,
  },
  btnBackText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});