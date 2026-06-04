import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

export default function Index() {
  const { user, userDoc, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/(auth)/login');
    } else if (!user.emailVerified) {
      router.replace('/(auth)/verify-email');
    } else if (!userDoc?.username) {
      router.replace('/(auth)/onboarding');
    } else if (!userDoc?.partner_id) {
      router.replace('/home');
    } else {
      router.replace('/(tabs)/messages');
    }
  }, [user, userDoc, loading]);

  return <View style={styles.container} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d0d18' },
});
