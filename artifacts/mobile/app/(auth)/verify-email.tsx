import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlamingoDecoration } from '@/components/FlamingoDecoration';
import { useAuth } from '@/contexts/AuthContext';
import { useColors } from '@/hooks/useColors';
import { auth } from '@/services/firebase';

export default function VerifyEmailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, signOut, resendVerification } = useAuth();
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [resent, setResent] = useState(false);

  const handleResend = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setResending(true);
    try {
      await resendVerification();
      setResent(true);
    } catch {
      /* ignore */
    } finally {
      setResending(false);
    }
  };

  const handleCheck = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setChecking(true);
    try {
      await auth.currentUser?.reload();
      // Auth state change will trigger redirect via index.tsx
    } catch {
      /* ignore */
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.flamingoWrap} pointerEvents="none">
        <FlamingoDecoration size={200} opacity={0.05} />
      </View>

      <View style={[styles.content, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 }]}>
        <View style={[styles.iconBox, { backgroundColor: colors.primary + '18', borderColor: colors.primary + '30' }]}>
          <Feather name="mail" size={36} color={colors.primary} />
        </View>

        <Text style={[styles.title, { color: colors.foreground }]}>Vérifie ton email</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Un email de vérification a été envoyé à{'\n'}
          <Text style={{ color: colors.foreground, fontFamily: 'Inter_600SemiBold' }}>
            {user?.email}
          </Text>
        </Text>

        {resent && (
          <View style={[styles.successBadge, { backgroundColor: '#4ade8018', borderColor: '#4ade8030' }]}>
            <Feather name="check-circle" size={14} color="#4ade80" />
            <Text style={[styles.successText, { color: '#4ade80' }]}>Email renvoyé !</Text>
          </View>
        )}

        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [styles.primaryBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
            onPress={handleCheck}
            disabled={checking}
          >
            {checking ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Feather name="refresh-cw" size={16} color="#fff" />
                <Text style={styles.primaryBtnText}>J'ai vérifié mon email</Text>
              </>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.secondaryBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
            onPress={handleResend}
            disabled={resending}
          >
            {resending ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>Renvoyer l'email</Text>
            )}
          </Pressable>

          <Pressable onPress={signOut} style={styles.signOutLink}>
            <Text style={[styles.signOutText, { color: colors.mutedForeground }]}>Se déconnecter</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flamingoWrap: { position: 'absolute', right: -30, bottom: 80, zIndex: 0 },
  content: { flex: 1, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center' },
  iconBox: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1, marginBottom: 28 },
  title: { fontSize: 26, fontFamily: 'Inter_700Bold', textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 15, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  successBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, marginBottom: 16 },
  successText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  actions: { width: '100%', gap: 12, marginTop: 8 },
  primaryBtn: { height: 54, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  secondaryBtn: { height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  secondaryBtnText: { fontSize: 16, fontFamily: 'Inter_500Medium' },
  signOutLink: { alignItems: 'center', paddingVertical: 8 },
  signOutText: { fontSize: 14, fontFamily: 'Inter_400Regular' },
});
