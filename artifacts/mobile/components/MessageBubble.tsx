import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import type { Message } from '@/services/firestore';

interface Props {
  message: Message;
  isMine: boolean;
  partnerDisplayName: string;
  onLongPress?: (message: Message) => void;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isToday) return 'Aujourd\'hui';
  if (d.toDateString() === yesterday.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

export const MessageBubble = memo(function MessageBubble({ message, isMine, partnerDisplayName, onLongPress }: Props) {
  const colors = useColors();

  return (
    <Pressable
      onLongPress={() => onLongPress?.(message)}
      delayLongPress={400}
      style={[styles.wrapper, isMine ? styles.wrapperRight : styles.wrapperLeft]}
    >
      <View
        style={[
          styles.bubble,
          isMine
            ? [styles.bubbleMine, { backgroundColor: colors.primary }]
            : [styles.bubblePartner, { backgroundColor: colors.card, borderColor: colors.border }],
        ]}
      >
        <Text style={[styles.text, { color: isMine ? '#fff' : colors.foreground }]}>
          {message.content}
        </Text>
        <Text style={[styles.time, { color: isMine ? 'rgba(255,255,255,0.6)' : colors.mutedForeground }]}>
          {formatTime(message.created_at)}
          {isMine && (
            <Text> {message.delivered_at ? ' ✓✓' : ' ✓'}</Text>
          )}
        </Text>
      </View>
    </Pressable>
  );
});

export function DateSeparator({ timestamp }: { timestamp: number }) {
  const colors = useColors();
  return (
    <View style={styles.dateSep}>
      <View style={[styles.dateLine, { backgroundColor: colors.border }]} />
      <Text style={[styles.dateText, { color: colors.mutedForeground }]}>
        {formatDate(timestamp)}
      </Text>
      <View style={[styles.dateLine, { backgroundColor: colors.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 16,
    paddingVertical: 2,
    maxWidth: '80%',
  },
  wrapperRight: { alignSelf: 'flex-end' },
  wrapperLeft: { alignSelf: 'flex-start' },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 2,
  },
  bubbleMine: {
    borderBottomRightRadius: 4,
  },
  bubblePartner: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  text: {
    fontSize: 15,
    lineHeight: 20,
    fontFamily: 'Inter_400Regular',
  },
  time: {
    fontSize: 11,
    textAlign: 'right',
    marginTop: 2,
  },
  dateSep: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    paddingHorizontal: 16,
    gap: 10,
  },
  dateLine: { flex: 1, height: 1 },
  dateText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
});
