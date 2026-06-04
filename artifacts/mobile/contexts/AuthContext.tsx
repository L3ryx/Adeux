import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { auth, isFirebaseConfigured } from '@/services/firebase';
import { createUserDoc, getUserDoc, updateUserDoc, type UserDoc } from '@/services/firestore';

interface AuthContextType {
  user: User | null;
  userDoc: UserDoc | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUserDoc: () => Promise<void>;
  updateProfile: (data: Partial<Pick<UserDoc, 'display_name' | 'avatar_url'>>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userDoc, setUserDoc] = useState<UserDoc | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  const loadUserDoc = useCallback(async (uid: string) => {
    try {
      const doc = await getUserDoc(uid);
      setUserDoc(doc);
    } catch (e) {
      console.warn('loadUserDoc error', e);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }
    const { onAuthStateChanged } = require('firebase/auth');
    const unsub = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await loadUserDoc(firebaseUser.uid);
      } else {
        setUserDoc(null);
      }
      setLoading(false);
    });
    return unsub;
  }, [loadUserDoc]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase not configured');
    const { signInWithEmailAndPassword } = require('firebase/auth');
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase not configured');
    const { createUserWithEmailAndPassword, sendEmailVerification } = require('firebase/auth');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await createUserDoc(cred.user.uid, email);
    await sendEmailVerification(cred.user);
  }, []);

  const signOut = useCallback(async () => {
    if (!auth) return;
    const { signOut: fbSignOut } = require('firebase/auth');
    await fbSignOut(auth);
    await AsyncStorage.removeItem('@adeux_partner_nickname');
    setUserDoc(null);
  }, []);

  const resendVerification = useCallback(async () => {
    if (!user || !auth) return;
    const { sendEmailVerification } = require('firebase/auth');
    await sendEmailVerification(user);
  }, [user]);

  const refreshUserDoc = useCallback(async () => {
    if (user) await loadUserDoc(user.uid);
  }, [user, loadUserDoc]);

  const updateProfile = useCallback(async (data: Partial<Pick<UserDoc, 'display_name' | 'avatar_url'>>) => {
    if (!user) return;
    await updateUserDoc(user.uid, data);
    setUserDoc((prev) => (prev ? { ...prev, ...data } : prev));
  }, [user]);

  return (
    <AuthContext.Provider value={{
      user, userDoc, loading,
      configured: isFirebaseConfigured,
      signIn, signUp, signOut, resendVerification, refreshUserDoc, updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
