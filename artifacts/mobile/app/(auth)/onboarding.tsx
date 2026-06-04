import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlamingoDecoration } from '@/components/FlamingoDecoration';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useAuth } from '@/contexts/AuthContext';
import { useColors } from '@/hooks/useColors';
import { setUsername } from '@/services/firestore';

const USERNAME_REGEX = /^[a-z0-9-]{3,20}$/;

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, refreshUserDoc } = useAuth();
  const [username, setUsernameInput] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isValid = USERNAME_REGEX.test(username);

  const handleContinue = async () => {
    if (!isValid) {
      setError('3-20 caractères, lettres minuscules, chiffres et tirets uniquement.');
      return;
    }
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    setError('');
    try {
      const result = await setUsername(user.uid, username);
      if (!result.success) {
        setError(result.error ?? 'Erreur');
        return;
      }
      if (displayName.trim()) {
        const { updateUserDoc } = await import('@/services/firestore');
        await updateUserDoc(user.uid, { display_name: displayName.trim() });
      }
      await refreshUserDoc();
      // Redirect to home (partner search) via index
    } catch (e) {
      setError('Erreur lors de la sauvegarde. Réessaie.');
    } finally {
      setLoading(false);
    }
  };

  const handleUsernameChange = (text: string) => {
    setUsernameInput(text.toLowerCase().replace(/[^a-z0-9-]/g, ''));
    setError('');
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: insets.top + 30, paddingBottom: insets.bottom + 40, paddingHorizontal: 28 }}
      bottomOffset={40}
    >
      <View style={styles.flamingoWrap} pointerEvents="none">
        <FlamingoDecoration size={160} opacity={0.06} />
      </View>

      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.foreground }]}>Bienvenue !</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Choisis ton identifiant pour{' '}
          <Text style={{ color: colors.primary, fontFamily: 'Inter_700Bold' }}>À Deux</Text>
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>Prénom ou nom d'affichage</Text>
        <View style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="user" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Ex : Marie"
            placeholderTextColor={colors.mutedForeground}
            value={displayName}
            onChangeText={setDisplayName}
            maxLength={30}
          />
        </View>

        <Text style={[styles.label, { color: colors.mutedForeground }]}>Ton @username unique</Text>
        <View style={[
          styles.inputWrap,
          { backgroundColor: colors.card, borderColor: username && !isValid ? colors.destructive : isValid ? '#4ade80' : colors.border },
        ]}>
          <Text style={[styles.atSign, { color: colors.primary }]}>@</Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="ton_identifiant"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
            value={username}
            onChangeText={handleUsernameChange}
            maxLength={20}
            returnKeyType="done"
            onSubmitEditing={handleContinue}
          />
          {isValid && <Feather name="check-circle" size={18} color="#4ade80" />}
        </View>

        <Text style={[styles.hint, { color: colors.mutedForeground }]}>
          3-20 caractères · lettres minuscules, chiffres et tirets
        </Text>
        <Text style={[styles.warning, { color: colors.mutedForeground }]}>
          Ton @username est permanent et ne peut pas être modifié.
        </Text>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: colors.destructive + '18', borderColor: colors.destructive + '40' }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: isValid ? colors.primary : colors.muted, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={handleContinue}
          disabled={loading || !isValid}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Continuer</Text>
          )}
        </Pressable>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flamingoWrap: { position: 'absolute', right: -10, top: 30, zIndex: 0 },
  header: { marginBottom: 40, marginTop: 20 },
  title: { fontSize: 32, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  subtitle: { fontSize: 16, fontFamily: 'Inter_400Regular', marginTop: 8, lineHeight: 22 },
  form: { gap: 10 },
  label: { fontSize: 13, fontFamily: 'Inter_500Medium', marginTop: 8, marginBottom: 2 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 16, height: 54,
  },
  atSign: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  input: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  hint: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  warning: { fontSize: 12, fontFamily: 'Inter_500Medium', marginTop: 4, fontStyle: 'italic' },
  errorBox: { padding: 12, borderRadius: 10, borderWidth: 1, marginTop: 4 },
  errorText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  button: { height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  buttonText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
