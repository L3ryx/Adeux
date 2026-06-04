import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getUserDoc, getUserByUsername, linkPartners, sendMessage as fsSend, subscribeToMessages, makeConversationId, type Message, type UserDoc } from '@/services/firestore';
import { saveMessages, getCachedMessages } from '@/services/sqliteService';
import { useAuth } from './AuthContext';

interface PartnerContextType {
  partner: UserDoc | null;
  messages: Message[];
  loadingPartner: boolean;
  loadingMessages: boolean;
  searchResult: UserDoc | null;
  searchError: string | null;
  searchUser: (username: string) => Promise<void>;
  linkPartner: (partnerId: string) => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  clearSearch: () => void;
}

const PartnerContext = createContext<PartnerContextType | null>(null);

export function PartnerProvider({ children }: { children: React.ReactNode }) {
  const { user, userDoc, refreshUserDoc } = useAuth();
  const [partner, setPartner] = useState<UserDoc | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingPartner, setLoadingPartner] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [searchResult, setSearchResult] = useState<UserDoc | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const unsubMessages = useRef<(() => void) | null>(null);

  // Load partner when userDoc.partner_id changes
  useEffect(() => {
    if (!userDoc?.partner_id) {
      setPartner(null);
      return;
    }
    setLoadingPartner(true);
    getUserDoc(userDoc.partner_id)
      .then(setPartner)
      .catch(console.warn)
      .finally(() => setLoadingPartner(false));
  }, [userDoc?.partner_id]);

  // Subscribe to messages when partner is known
  useEffect(() => {
    unsubMessages.current?.();
    if (!user || !partner) {
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    const conversationId = makeConversationId(user.uid, partner.uid);

    // Load cached messages first
    const cached = getCachedMessages(conversationId);
    if (cached.length > 0) {
      setMessages(cached);
      setLoadingMessages(false);
    }

    unsubMessages.current = subscribeToMessages(user.uid, partner.uid, (msgs) => {
      setMessages(msgs);
      saveMessages(msgs);
      setLoadingMessages(false);
    });

    return () => { unsubMessages.current?.(); };
  }, [user, partner]);

  const searchUser = useCallback(async (username: string) => {
    setSearchError(null);
    setSearchResult(null);
    if (!username.trim()) return;
    if (username.toLowerCase() === userDoc?.username) {
      setSearchError('Vous ne pouvez pas vous lier à vous-même.');
      return;
    }
    try {
      const result = await getUserByUsername(username.trim());
      if (!result) {
        setSearchError(`Aucun utilisateur trouvé pour @${username}`);
      } else if (result.partner_locked) {
        setSearchError(`@${username} est déjà lié à quelqu'un.`);
      } else {
        setSearchResult(result);
      }
    } catch (e) {
      setSearchError('Erreur lors de la recherche. Vérifiez votre connexion.');
    }
  }, [userDoc?.username]);

  const linkPartner = useCallback(async (partnerId: string) => {
    if (!user) return;
    await linkPartners(user.uid, partnerId);
    await refreshUserDoc();
  }, [user, refreshUserDoc]);

  const sendMessage = useCallback(async (content: string) => {
    if (!user || !partner || !content.trim()) return;
    await fsSend(user.uid, partner.uid, content.trim());
  }, [user, partner]);

  const clearSearch = useCallback(() => {
    setSearchResult(null);
    setSearchError(null);
  }, []);

  return (
    <PartnerContext.Provider value={{ partner, messages, loadingPartner, loadingMessages, searchResult, searchError, searchUser, linkPartner, sendMessage, clearSearch }}>
      {children}
    </PartnerContext.Provider>
  );
}

export function usePartner(): PartnerContextType {
  const ctx = useContext(PartnerContext);
  if (!ctx) throw new Error('usePartner must be used inside PartnerProvider');
  return ctx;
}
