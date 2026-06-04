import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlamingoDecoration } from '@/components/FlamingoDecoration';
import { useAuth } from '@/contexts/AuthContext';
import { usePartner } from '@/contexts/PartnerContext';
import { useColors } from '@/hooks/useColors';

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { userDoc, signOut } = useAuth();
  const { searchUser, linkPartner, searchResult, searchError, clearSearch } = usePartner();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [linking, setLinking] = useState(false);
  const [linked, setLinked] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSearching(true);
    await searchUser(query.trim().replace(/^@/, ''));
    setSearching(false);
  };

  const handleLink = async () => {
    if (!searchResult) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLinking(true);
    try {
      await linkPartner(searchResult.uid);
      setLinked(true);
    } catch {
      /* ignore */
    } finally {
      setLinking(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Flamingo decorations */}
      <View style={[styles.flamingo1]} pointerEvents="none">
        <FlamingoDecoration size={200} opacity={0.05} />
      </View>
      <View style={[styles.flamingo2]} pointerEvents="none">
        <FlamingoDecoration size={120} opacity={0.04} />
      </View>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.appName, { color: colors.primary }]}>À Deux</Text>
            {userDoc?.username ? (
              <Text style={[styles.usernameLabel, { color: colors.mutedForeground }]}>
                @{userDoc.username}
              </Text>
            ) : null}
          </View>
          <Pressable onPress={signOut} hitSlop={10}>
            <Feather name="log-out" size={20} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <Text style={[styles.headline, { color: colors.foreground }]}>
          Trouve ton{'\n'}partenaire
        </Text>
        <Text style={[styles.desc, { color: colors.mutedForeground }]}>
          Saisis le @username de ta/ton partenaire pour vous lier définitivement. Cette liaison est permanente et irréversible.
        </Text>
      </View>

      {/* Search */}
      <View style={styles.searchSection}>
        <View style={[styles.searchRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.atSign, { color: colors.primary }]}>@</Text>
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="username du partenaire"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
            value={query}
            onChangeText={(t) => { setQuery(t); clearSearch(); }}
            returnKeyType="search"
            onSubmitEditing={handleSearch}
          />
          {query.length > 0 && (
            <Pressable onPress={() => { setQuery(''); clearSearch(); }} hitSlop={8}>
              <Feather name="x" size={18} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

        <Pressable
          style={({ pressed }) => [styles.searchBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
          onPress={handleSearch}
          disabled={searching || !query.trim()}
        >
          {searching ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Feather name="search" size={16} color="#fff" />
              <Text style={styles.searchBtnText}>Rechercher</Text>
            </>
          )}
        </Pressable>

        {/* Error */}
        {searchError ? (
          <View style={[styles.errorBox, { backgroundColor: colors.destructive + '18', borderColor: colors.destructive + '40' }]}>
            <Feather name="alert-circle" size={14} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{searchError}</Text>
          </View>
        ) : null}

        {/* Result */}
        {searchResult && !linked ? (
          <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.primary + '60' }]}>
            <View style={[styles.avatar, { backgroundColor: colors.primary + '22' }]}>
              <Text style={[styles.avatarInitial, { color: colors.primary }]}>
                {(searchResult.display_name || searchResult.username)[0].toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.resultName, { color: colors.foreground }]}>
                {searchResult.display_name || searchResult.username}
              </Text>
              <Text style={[styles.resultUsername, { color: colors.mutedForeground }]}>
                @{searchResult.username}
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.linkBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
              onPress={handleLink}
              disabled={linking}
            >
              {linking ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Feather name="link-2" size={18} color="#fff" />
              )}
            </Pressable>
          </View>
        ) : null}

        {linked && (
          <View style={[styles.successBox, { backgroundColor: '#4ade8018', borderColor: '#4ade8040' }]}>
            <Feather name="check-circle" size={18} color="#4ade80" />
            <Text style={[styles.successText, { color: '#4ade80' }]}>
              Liaison établie ! Chargement...
            </Text>
          </View>
        )}

        {/* Warning */}
        <View style={[styles.warningBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Feather name="alert-triangle" size={14} color={colors.mutedForeground} />
          <Text style={[styles.warningText, { color: colors.mutedForeground }]}>
            La liaison est permanente et ne peut pas être annulée. Tu ne pourras plus lier ton compte à quelqu'un d'autre.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flamingo1: { position: 'absolute', right: -20, top: 80 },
  flamingo2: { position: 'absolute', left: -30, bottom: 100 },
  header: { paddingHorizontal: 24, marginBottom: 32 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  appName: { fontSize: 28, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  usernameLabel: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 2 },
  headline: { fontSize: 36, fontFamily: 'Inter_700Bold', letterSpacing: -0.5, lineHeight: 44, marginBottom: 12 },
  desc: { fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 22 },
  searchSection: { paddingHorizontal: 24, gap: 14 },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, height: 54,
  },
  atSign: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  searchInput: { flex: 1, fontSize: 16, fontFamily: 'Inter_400Regular' },
  searchBtn: { height: 54, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  searchBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  errorBox: { flexDirection: 'row', gap: 8, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  errorText: { flex: 1, fontSize: 13, fontFamily: 'Inter_400Regular' },
  resultCard: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 14, borderWidth: 1.5, alignItems: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  resultName: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  resultUsername: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 2 },
  linkBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  successBox: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  successText: { flex: 1, fontSize: 14, fontFamily: 'Inter_500Medium' },
  warningBox: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: 'flex-start' },
  warningText: { flex: 1, fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18 },
});
