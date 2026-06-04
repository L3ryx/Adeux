import { Feather } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AIScoreCard } from '@/components/AIScoreCard';
import { FlamingoDecoration } from '@/components/FlamingoDecoration';
import { useAI } from '@/contexts/AIContext';
import { usePartner } from '@/contexts/PartnerContext';
import { useColors } from '@/hooks/useColors';

export default function AnalysisScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { messages } = usePartner();
  const { analysisResult, isAnalyzing, runAnalysis, runConflictAnalysis, isAnalyzingConflict, modelStatus } = useAI();

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: insets.bottom + 40, paddingHorizontal: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.flamingoWrap} pointerEvents="none">
        <FlamingoDecoration size={130} opacity={0.05} />
      </View>

      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>Analyse</Text>
          <Text style={[styles.pageSubtitle, { color: colors.mutedForeground }]}>
            {messages.length} messages analysés
          </Text>
        </View>
        <View style={[styles.modelBadge, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.modelDot, { backgroundColor: modelStatus === 'regex' ? '#facc15' : '#4ade80' }]} />
          <Text style={[styles.modelLabel, { color: colors.mutedForeground }]}>
            {modelStatus === 'regex' ? 'Analyse regex' : 'Qwen 3'}
          </Text>
        </View>
      </View>

      {messages.length === 0 ? (
        <View style={styles.emptyState}>
          <Feather name="activity" size={48} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Pas encore de données</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Commencez à échanger des messages avec votre partenaire pour que l'analyse IA démarre.
          </Text>
        </View>
      ) : isAnalyzing && !analysisResult ? (
        <View style={styles.loadingState}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={[styles.analyzingText, { color: colors.mutedForeground }]}>Analyse en cours...</Text>
        </View>
      ) : analysisResult ? (
        <>
          <AIScoreCard result={analysisResult} />

          <View style={styles.actionRow}>
            <Pressable
              style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
              onPress={runAnalysis}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <ActivityIndicator color={colors.primary} size="small" />
              ) : (
                <>
                  <Feather name="refresh-cw" size={16} color={colors.primary} />
                  <Text style={[styles.actionBtnText, { color: colors.primary }]}>Relancer</Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
              onPress={runConflictAnalysis}
              disabled={isAnalyzingConflict}
            >
              {isAnalyzingConflict ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Feather name="zap" size={16} color="#fff" />
                  <Text style={[styles.actionBtnText, { color: '#fff' }]}>Analyser un conflit</Text>
                </>
              )}
            </Pressable>
          </View>

          <View style={[styles.llmNote, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="cpu" size={14} color={colors.mutedForeground} />
            <Text style={[styles.llmNoteText, { color: colors.mutedForeground }]}>
              L'analyse IA complète (Qwen 3 via llama.rn) nécessite un build natif Android (EAS Build). L'analyse par patterns est active en mode aperçu.
            </Text>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flamingoWrap: { position: 'absolute', right: -20, top: 100 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  pageTitle: { fontSize: 26, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 4 },
  modelBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  modelDot: { width: 6, height: 6, borderRadius: 3 },
  modelLabel: { fontSize: 11, fontFamily: 'Inter_500Medium' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 80, paddingHorizontal: 20 },
  emptyTitle: { fontSize: 20, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22 },
  loadingState: { alignItems: 'center', gap: 16, marginTop: 80 },
  analyzingText: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  actionBtn: {
    flex: 1, height: 48, borderRadius: 14, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1,
  },
  actionBtnText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  llmNote: {
    flexDirection: 'row', gap: 10, padding: 14, borderRadius: 12,
    borderWidth: 1, alignItems: 'flex-start', marginBottom: 20,
  },
  llmNoteText: { flex: 1, fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18 },
});
