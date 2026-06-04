import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlamingoDecoration } from '@/components/FlamingoDecoration';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useAuth } from '@/contexts/AuthContext';
import { usePartner } from '@/contexts/PartnerContext';
import { useColors } from '@/hooks/useColors';

const NICKNAME_KEY = '@adeux_partner_nickname';
const AVATAR_KEY = '@adeux_local_avatar';

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, userDoc, signOut, updateProfile } = useAuth();
  const { partner } = usePartner();
  const [displayName, setDisplayName] = useState(userDoc?.display_name ?? '');
  const [nickname, setNickname] = useState('');
  const [localAvatar, setLocalAvatar] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  useEffect(() => {
    AsyncStorage.getItem(NICKNAME_KEY).then((v) => setNickname(v ?? ''));
    AsyncStorage.getItem(AVATAR_KEY).then((v) => setLocalAvatar(v));
  }, []);

  useEffect(() => {
    setDisplayName(userDoc?.display_name ?? '');
  }, [userDoc?.display_name]);

  const handleSave = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSaving(true);
    setSaved(false);
    try {
      await updateProfile({ display_name: displayName.trim() });
      await AsyncStorage.setItem(NICKNAME_KEY, nickname);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder les modifications.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission requise', 'Autorisez l\'accès à la galerie pour choisir une photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      setLocalAvatar(uri);
      await AsyncStorage.setItem(AVATAR_KEY, uri);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Déconnexion',
      'Es-tu sûr de vouloir te déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Déconnexion', style: 'destructive', onPress: signOut },
      ]
    );
  };

  const initial = (userDoc?.display_name || userDoc?.username || '?')[0].toUpperCase();
  const partnerInitial = (partner?.display_name || partner?.username || '?')[0].toUpperCase();

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: insets.bottom + 60, paddingHorizontal: 20 }}
      bottomOffset={60}
    >
      <View style={styles.flamingoWrap} pointerEvents="none">
        <FlamingoDecoration size={120} opacity={0.05} />
      </View>

      <Text style={[styles.pageTitle, { color: colors.foreground }]}>Profil</Text>

      {/* Avatar */}
      <View style={styles.avatarSection}>
        <Pressable onPress={handlePickAvatar} style={styles.avatarWrapper}>
          {localAvatar ? (
            <Image source={{ uri: localAvatar }} style={styles.avatarImage} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '22' }]}>
              <Text style={[styles.avatarInitial, { color: colors.primary }]}>{initial}</Text>
            </View>
          )}
          <View style={[styles.avatarEditBadge, { backgroundColor: colors.primary }]}>
            <Feather name="camera" size={12} color="#fff" />
          </View>
        </Pressable>
        <Text style={[styles.usernameDisplay, { color: colors.mutedForeground }]}>
          @{userDoc?.username}
        </Text>
      </View>

      {/* Form */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>MON PROFIL</Text>

        <View style={styles.fieldRow}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Prénom</Text>
          <TextInput
            style={[styles.fieldInput, { color: colors.foreground, borderColor: colors.border }]}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Ton prénom"
            placeholderTextColor={colors.mutedForeground}
            maxLength={30}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.fieldRow}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Username</Text>
          <Text style={[styles.fieldValue, { color: colors.foreground }]}>@{userDoc?.username}</Text>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.fieldRow}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Email</Text>
          <Text style={[styles.fieldValue, { color: colors.foreground }]} numberOfLines={1}>
            {user?.email}
          </Text>
        </View>
      </View>

      {/* Partner nickname */}
      {partner && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>TON PARTENAIRE</Text>
          <View style={styles.partnerRow}>
            <View style={[styles.partnerAvatar, { backgroundColor: colors.primary + '22' }]}>
              <Text style={[styles.partnerInitialText, { color: colors.primary }]}>{partnerInitial}</Text>
            </View>
            <View>
              <Text style={[styles.partnerName, { color: colors.foreground }]}>
                {partner.display_name || partner.username}
              </Text>
              <Text style={[styles.partnerUsername, { color: colors.mutedForeground }]}>
                @{partner.username}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.fieldRow}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Surnom local</Text>
            <TextInput
              style={[styles.fieldInput, { color: colors.foreground, borderColor: colors.border }]}
              value={nickname}
              onChangeText={setNickname}
              placeholder="Mon amour..."
              placeholderTextColor={colors.mutedForeground}
              maxLength={30}
            />
          </View>
          <Text style={[styles.nicknameHint, { color: colors.mutedForeground }]}>
            Ce surnom est stocké localement et n'est jamais partagé.
          </Text>
        </View>
      )}

      {/* Save */}
      <Pressable
        style={({ pressed }) => [styles.saveBtn, { backgroundColor: saved ? '#4ade80' : colors.primary, opacity: pressed ? 0.85 : 1 }]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : saved ? (
          <>
            <Feather name="check" size={16} color="#fff" />
            <Text style={styles.saveBtnText}>Sauvegardé !</Text>
          </>
        ) : (
          <Text style={styles.saveBtnText}>Enregistrer</Text>
        )}
      </Pressable>

      {/* Sign out */}
      <Pressable onPress={handleSignOut} style={styles.signOutBtn}>
        <Feather name="log-out" size={16} color={colors.destructive} />
        <Text style={[styles.signOutText, { color: colors.destructive }]}>Se déconnecter</Text>
      </Pressable>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flamingoWrap: { position: 'absolute', right: -10, top: 80 },
  pageTitle: { fontSize: 26, fontFamily: 'Inter_700Bold', letterSpacing: -0.5, marginBottom: 24 },
  avatarSection: { alignItems: 'center', marginBottom: 28 },
  avatarWrapper: { position: 'relative', marginBottom: 10 },
  avatarImage: { width: 88, height: 88, borderRadius: 44 },
  avatarPlaceholder: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontSize: 36, fontFamily: 'Inter_700Bold' },
  avatarEditBadge: { position: 'absolute', bottom: 2, right: 2, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  usernameDisplay: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  section: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 12, marginBottom: 14 },
  sectionTitle: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.8, marginBottom: 4 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  fieldLabel: { fontSize: 14, fontFamily: 'Inter_500Medium', width: 80 },
  fieldInput: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', borderBottomWidth: 1, paddingBottom: 4, paddingTop: 2 },
  fieldValue: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'right' },
  divider: { height: 1 },
  partnerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  partnerAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  partnerInitialText: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  partnerName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  partnerUsername: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  nicknameHint: { fontSize: 11, fontFamily: 'Inter_400Regular', fontStyle: 'italic' },
  saveBtn: { height: 54, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 16 },
  saveBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  signOutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 14 },
  signOutText: { fontSize: 15, fontFamily: 'Inter_500Medium' },
});
