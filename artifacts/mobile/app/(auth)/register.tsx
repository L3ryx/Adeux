import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlamingoDecoration } from '@/components/FlamingoDecoration';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useAuth } from '@/contexts/AuthContext';
import { useColors } from '@/hooks/useColors';

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const handleRegister = async () => {
    if (!email || !password || !confirm) { setError('Remplis tous les champs.'); return; }
    if (password !== confirm) { setError('Les mots de passe ne correspondent pas.'); return; }
    if (password.length < 6) { setError('Le mot de passe doit faire au moins 6 caractères.'); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLoading(true);
    setError('');
    try {
      await signUp(email.trim(), password);
      // Auth state change will redirect to verify-email
    } catch (e: any) {
      const msg = e?.code === 'auth/email-already-in-use'
        ? 'Cet email est déjà utilisé.'
        : e?.code === 'auth/invalid-email'
        ? 'Email invalide.'
        : 'Erreur lors de la création du compte.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40, paddingHorizontal: 28 }}
      bottomOffset={40}
    >
      <View style={styles.flamingoWrap} pointerEvents="none">
        <FlamingoDecoration size={140} opacity={0.05} />
      </View>

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Feather name="arrow-left" size={22} color={colors.mutedForeground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Créer un compte</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Rejoins{' '}
          <Text style={{ color: colors.primary, fontFamily: 'Inter_700Bold' }}>À Deux</Text>
        </Text>
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: colors.destructive + '18', borderColor: colors.destructive + '40' }]}>
          <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.form}>
        <View style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="mail" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Email"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="lock" size={18} color={colors.mutedForeground} />
          <TextInput
            ref={passwordRef}
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Mot de passe (min. 6 caractères)"
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
            value={password}
            onChangeText={setPassword}
          />
        </View>

        <View style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="check-circle" size={18} color={colors.mutedForeground} />
          <TextInput
            ref={confirmRef}
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Confirmer le mot de passe"
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry
            returnKeyType="done"
            onSubmitEditing={handleRegister}
            value={confirm}
            onChangeText={setConfirm}
          />
        </View>

        <Pressable
          style={({ pressed }) => [styles.button, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Créer mon compte</Text>
          )}
        </Pressable>
      </View>

      <Pressable onPress={() => router.back()} style={styles.switchLink}>
        <Text style={[styles.switchText, { color: colors.mutedForeground }]}>
          Déjà un compte ?{' '}
          <Text style={{ color: colors.primary, fontFamily: 'Inter_600SemiBold' }}>Se connecter</Text>
        </Text>
      </Pressable>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flamingoWrap: { position: 'absolute', right: -10, top: 40, zIndex: 0 },
  header: { marginBottom: 40, marginTop: 20 },
  backButton: { marginBottom: 16 },
  title: { fontSize: 30, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  subtitle: { fontSize: 16, fontFamily: 'Inter_400Regular', marginTop: 6 },
  errorBox: { padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 16 },
  errorText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  form: { gap: 14 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, height: 54,
  },
  input: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  button: { height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  buttonText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  switchLink: { alignItems: 'center', marginTop: 32 },
  switchText: { fontSize: 14, fontFamily: 'Inter_400Regular' },
});
