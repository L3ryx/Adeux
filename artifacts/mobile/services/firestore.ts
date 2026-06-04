import type {
  Firestore,
} from 'firebase/firestore';
import { db } from './firebase';

export interface UserDoc {
  uid: string;
  username: string;
  display_name: string;
  email: string;
  avatar_url: string | null;
  partner_id: string | null;
  partner_locked: boolean;
  created_at: number;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  conversation_id: string;
  content: string;
  created_at: number;
  delivered_at: number | null;
}

export function makeConversationId(uid1: string, uid2: string): string {
  return [uid1, uid2].sort().join('_');
}

function requireDb(): Firestore {
  if (!db) throw new Error('Firebase non configuré. Ajoutez vos clés Firebase dans les secrets.');
  return db as Firestore;
}

// ─── Users ───────────────────────────────────────────────────────────────────

export async function createUserDoc(uid: string, email: string): Promise<void> {
  const { doc, setDoc } = await import('firebase/firestore');
  await setDoc(doc(requireDb(), 'users', uid), {
    uid, username: '', display_name: '', email,
    avatar_url: null, partner_id: null, partner_locked: false,
    created_at: Date.now(),
  });
}

export async function getUserDoc(uid: string): Promise<UserDoc | null> {
  const { doc, getDoc } = await import('firebase/firestore');
  const snap = await getDoc(doc(requireDb(), 'users', uid));
  return snap.exists() ? (snap.data() as UserDoc) : null;
}

export async function getUserByUsername(username: string): Promise<UserDoc | null> {
  const { collection, getDocs, limit, query, where } = await import('firebase/firestore');
  const q = query(collection(requireDb(), 'users'), where('username', '==', username.toLowerCase()), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].data() as UserDoc;
}

export async function updateUserDoc(uid: string, data: Partial<UserDoc>): Promise<void> {
  const { doc, updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(requireDb(), 'users', uid), data as Record<string, unknown>);
}

export async function setUsername(uid: string, username: string): Promise<{ success: boolean; error?: string }> {
  const existing = await getUserByUsername(username);
  if (existing) return { success: false, error: "Ce nom d'utilisateur est déjà pris." };
  await updateUserDoc(uid, { username: username.toLowerCase() });
  return { success: true };
}

export async function linkPartners(uid: string, partnerId: string): Promise<void> {
  const { doc, writeBatch } = await import('firebase/firestore');
  const fdb = requireDb();
  const batch = writeBatch(fdb);
  batch.update(doc(fdb, 'users', uid), { partner_id: partnerId, partner_locked: true });
  batch.update(doc(fdb, 'users', partnerId), { partner_id: uid, partner_locked: true });
  await batch.commit();
}

// ─── Messages ─────────────────────────────────────────────────────────────────

export async function sendMessage(senderId: string, receiverId: string, content: string): Promise<string> {
  const { addDoc, collection } = await import('firebase/firestore');
  const conversationId = makeConversationId(senderId, receiverId);
  const ref = await addDoc(collection(requireDb(), 'messages'), {
    sender_id: senderId, receiver_id: receiverId,
    conversation_id: conversationId, content,
    created_at: Date.now(), delivered_at: null,
  });
  return ref.id;
}

export function subscribeToMessages(
  userId: string,
  partnerId: string,
  callback: (messages: Message[]) => void
): () => void {
  try {
    const fdb = requireDb();
    const { collection, onSnapshot, orderBy, query, where, limit } = require('firebase/firestore');
    const conversationId = makeConversationId(userId, partnerId);
    const q = query(
      collection(fdb, 'messages'),
      where('conversation_id', '==', conversationId),
      orderBy('created_at', 'desc'),
      limit(200)
    );
    return onSnapshot(q, (snap: any) => {
      const msgs: Message[] = snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Omit<Message, 'id'>) }));
      callback(msgs);
    });
  } catch {
    return () => {};
  }
}

export async function markDelivered(messageId: string): Promise<void> {
  const { doc, updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(requireDb(), 'messages', messageId), { delivered_at: Date.now() });
}

export async function saveAnalysis(userId: string, analysis: Record<string, unknown>): Promise<void> {
  const { addDoc, collection } = await import('firebase/firestore');
  await addDoc(collection(requireDb(), 'analyses'), {
    user_id: userId, ...analysis, created_at: Date.now(),
  });
}

export async function savePushToken(userId: string, token: string): Promise<void> {
  const { doc, setDoc } = await import('firebase/firestore');
  await setDoc(doc(requireDb(), 'push_tokens', userId), {
    user_id: userId, token, updated_at: Date.now(),
  });
}
