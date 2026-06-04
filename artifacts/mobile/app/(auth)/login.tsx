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

const isConfigured = !!(process.env.EXPO_PUBLIC_FIREBASE_API_KEY);

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const passwordRef = useRef<TextInput>(null);

  const handleLogin = async () => {
    if (!email || !password) { setError('Remplis tous les champs.'); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLoading(true);
    setError('');
    try {
      await signIn(email.trim(), password);
    } catch (e: any) {
      const msg = e?.code === 'auth/invalid-credential' || e?.code === 'auth/wrong-password'
        ? 'Email ou mot de passe incorrect.'
        : e?.code === 'auth/user-not-found'
        ? 'Aucun compte trouvé pour cet email.'
        : 'Erreur de connexion. Réessaie.';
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
      {/* Flamingo decoration */}
      <View style={styles.flamingoWrap} pointerEvents="none">
        <FlamingoDecoration size={180} opacity={0.06} />
      </View>

      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.primary }]}>À Deux</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          L'espace de votre relation
        </Text>
      </View>

      {!isConfigured && (
        <View style={[styles.banner, { backgroundColor: '#fb923c22', borderColor: '#fb923c44' }]}>
          <Feather name="alert-triangle" size={14} color="#fb923c" />
          <Text style={[styles.bannerText, { color: '#fb923c' }]}>
            Firebase non configuré — ajoutez vos clés dans les secrets
          </Text>
        </View>
      )}

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: colors.destructive + '18', borderColor: colors.destructive + '40' }]}>
          <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
        </View>
      ) : null}

      {/* Inputs */}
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
            placeholder="Mot de passe"
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry={!showPassword}
            returnKeyType="done"
            onSubmitEditing={handleLogin}
            value={password}
            onChangeText={setPassword}
          />
          <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
            <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Se connecter</Text>
          )}
        </Pressable>
      </View>

      <Pressable onPress={() => router.push('/(auth)/register')} style={styles.switchLink}>
        <Text style={[styles.switchText, { color: colors.mutedForeground }]}>
          Pas encore de compte ?{' '}
          <Text style={{ color: colors.primary, fontFamily: 'Inter_600SemiBold' }}>Créer un compte</Text>
        </Text>
      </Pressable>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flamingoWrap: { position: 'absolute', right: -20, top: 60, zIndex: 0 },
  header: { alignItems: 'center', marginBottom: 48, marginTop: 40 },
  title: { fontSize: 42, fontFamily: 'Inter_700Bold', letterSpacing: -1 },
  subtitle: { fontSize: 16, fontFamily: 'Inter_400Regular', marginTop: 6 },
  banner: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 16, alignItems: 'center' },
  bannerText: { flex: 1, fontSize: 12, fontFamily: 'Inter_400Regular' },
  errorBox: { padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 16 },
  errorText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  form: { gap: 14 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, height: 54,
  },
  input: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  button: {
    height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 6,
  },
  buttonText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  switchLink: { alignItems: 'center', marginTop: 32 },
  switchText: { fontSize: 14, fontFamily: 'Inter_400Regular' },
});
