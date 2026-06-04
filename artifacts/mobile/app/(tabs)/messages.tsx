import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DateSeparator, MessageBubble } from '@/components/MessageBubble';
import { useAI } from '@/contexts/AIContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePartner } from '@/contexts/PartnerContext';
import { useColors } from '@/hooks/useColors';
import type { Message } from '@/services/firestore';

export default function MessagesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, userDoc } = useAuth();
  const { partner, messages, loadingMessages, sendMessage } = usePartner();
  const { runConflictAnalysis, conflictAdvice, isAnalyzingConflict, clearConflictAdvice } = useAI();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showConflict, setShowConflict] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const handleSend = useCallback(async () => {
    if (!text.trim() || sending) return;
    const content = text.trim();
    setText('');
    setSending(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await sendMessage(content);
    } catch {
      setText(content);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }, [text, sending, sendMessage]);

  const handleLongPress = useCallback((msg: Message) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    runConflictAnalysis();
    setShowConflict(true);
  }, [runConflictAnalysis]);

  const closeConflict = useCallback(() => {
    setShowConflict(false);
    clearConflictAdvice();
  }, [clearConflictAdvice]);

  // Insert date separators
  const listData: Array<Message | { type: 'date'; timestamp: number; id: string }> = [];
  let lastDate = '';
  for (const msg of messages) {
    const d = new Date(msg.created_at).toDateString();
    if (d !== lastDate) {
      listData.push({ type: 'date', timestamp: msg.created_at, id: `date_${msg.created_at}` });
      lastDate = d;
    }
    listData.push(msg);
  }

  const renderItem = useCallback(({ item }: { item: typeof listData[0] }) => {
    if ('type' in item && item.type === 'date') {
      return <DateSeparator timestamp={item.timestamp} />;
    }
    const msg = item as Message;
    return (
      <MessageBubble
        message={msg}
        isMine={msg.sender_id === user?.uid}
        partnerDisplayName={partner?.display_name ?? partner?.username ?? ''}
        onLongPress={handleLongPress}
      />
    );
  }, [user?.uid, partner, handleLongPress]);

  const keyExtractor = useCallback((item: typeof listData[0]) => item.id, []);

  const TENSION_COLORS = {
    faible: '#4ade80',
    modéré: '#facc15',
    élevé: '#fb923c',
    critique: '#f87171',
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        {partner ? (
          <>
            <View style={[styles.partnerAvatar, { backgroundColor: colors.primary + '22' }]}>
              <Text style={[styles.partnerInitial, { color: colors.primary }]}>
                {(partner.display_name || partner.username)[0].toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={[styles.partnerName, { color: colors.foreground }]}>
                {partner.display_name || partner.username}
              </Text>
              <Text style={[styles.partnerUsername, { color: colors.mutedForeground }]}>
                @{partner.username}
              </Text>
            </View>
          </>
        ) : (
          <Text style={[styles.partnerName, { color: colors.mutedForeground }]}>Chargement...</Text>
        )}
      </View>

      {/* Messages */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
        {loadingMessages && messages.length === 0 ? (
          <View style={styles.loadingCenter}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : messages.length === 0 ? (
          <View style={styles.emptyCenter}>
            <Feather name="message-circle" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Dites bonjour !</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Envoyez votre premier message à {partner?.display_name ?? partner?.username ?? 'votre partenaire'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={listData}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            inverted
            contentContainerStyle={styles.messageList}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEnabled
          />
        )}

        {/* Input */}
        <View style={[styles.inputBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + 4 }]}>
          <TextInput
            ref={inputRef}
            style={[styles.input, { color: colors.foreground, backgroundColor: colors.surface, borderColor: colors.border }]}
            placeholder="Écris quelque chose..."
            placeholderTextColor={colors.mutedForeground}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={1000}
            returnKeyType="default"
          />
          <Pressable
            style={({ pressed }) => [
              styles.sendBtn,
              { backgroundColor: text.trim() ? colors.primary : colors.border, opacity: pressed ? 0.8 : 1 },
            ]}
            onPress={handleSend}
            disabled={!text.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Feather name="send" size={18} color="#fff" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Conflict analysis modal */}
      <Modal visible={showConflict} transparent animationType="slide" onRequestClose={closeConflict}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Analyse de conflit</Text>
            {isAnalyzingConflict ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
            ) : conflictAdvice ? (
              <View style={{ gap: 14 }}>
                <View style={[styles.tensionBadge, { backgroundColor: TENSION_COLORS[conflictAdvice.tensionLevel] + '20' }]}>
                  <Text style={[styles.tensionText, { color: TENSION_COLORS[conflictAdvice.tensionLevel] }]}>
                    Tension : {conflictAdvice.tensionLevel.charAt(0).toUpperCase() + conflictAdvice.tensionLevel.slice(1)}
                  </Text>
                </View>
                <Text style={[styles.conflictSummary, { color: colors.foreground }]}>{conflictAdvice.summary}</Text>
                <Text style={[styles.adviceTitle, { color: colors.mutedForeground }]}>CONSEILS</Text>
                {conflictAdvice.advice.map((tip, i) => (
                  <View key={i} style={styles.adviceRow}>
                    <View style={[styles.adviceDot, { backgroundColor: colors.primary }]} />
                    <Text style={[styles.adviceText, { color: colors.foreground }]}>{tip}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <Pressable
              style={({ pressed }) => [styles.closeBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
              onPress={closeConflict}
            >
              <Text style={styles.closeBtnText}>Fermer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingBottom: 12,
    borderBottomWidth: 1,
  },
  partnerAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  partnerInitial: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  partnerName: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  partnerUsername: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: 'Inter_600SemiBold' },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20 },
  messageList: { paddingVertical: 12, flexGrow: 1, justifyContent: 'flex-end' },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    paddingHorizontal: 12, paddingTop: 10,
    borderTopWidth: 1,
  },
  input: {
    flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderRadius: 22,
    paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, fontFamily: 'Inter_400Regular',
  },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalSheet: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: 1, padding: 24, paddingTop: 12, gap: 12, maxHeight: '80%',
  },
  modalHandle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', marginBottom: 4 },
  tensionBadge: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, alignSelf: 'flex-start' },
  tensionText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  conflictSummary: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 22 },
  adviceTitle: { fontSize: 12, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.5, marginTop: 4 },
  adviceRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  adviceDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  adviceText: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  closeBtn: { height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  closeBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
