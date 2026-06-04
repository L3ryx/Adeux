import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useColors } from '@/hooks/useColors';
import type { AnalysisResult, RedFlag } from '@/services/aiAnalysis';

interface ScoreRingProps {
  score: number;
  size: number;
}

function ScoreRing({ score, size }: ScoreRingProps) {
  const colors = useColors();
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const scoreColor =
    score >= 75 ? '#4ade80' :
    score >= 50 ? '#facc15' :
    score >= 30 ? '#fb923c' : '#f87171';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2} cy={size / 2} r={radius}
          stroke={colors.border} strokeWidth={strokeWidth} fill="none"
        />
        <Circle
          cx={size / 2} cy={size / 2} r={radius}
          stroke={scoreColor} strokeWidth={strokeWidth} fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={[styles.scoreNumber, { color: scoreColor }]}>{score}</Text>
      <Text style={[styles.scoreLabel, { color: colors.mutedForeground }]}>/100</Text>
    </View>
  );
}

interface SubScoreBarProps {
  label: string;
  value: number;
}

function SubScoreBar({ label, value }: SubScoreBarProps) {
  const colors = useColors();
  const barColor =
    value >= 70 ? '#4ade80' :
    value >= 45 ? '#facc15' : '#f87171';

  return (
    <View style={styles.subScoreRow}>
      <Text style={[styles.subLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={[styles.barTrack, { backgroundColor: colors.border }]}>
        <View style={[styles.barFill, { width: `${value}%` as `${number}%`, backgroundColor: barColor }]} />
      </View>
      <Text style={[styles.subValue, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

const SEVERITY_COLORS: Record<RedFlag['severity'], string> = {
  low: '#facc15',
  medium: '#fb923c',
  high: '#f87171',
};

const SEVERITY_LABELS: Record<RedFlag['severity'], string> = {
  low: 'Faible',
  medium: 'Moyen',
  high: 'Élevé',
};

interface Props {
  result: AnalysisResult;
}

export function AIScoreCard({ result }: Props) {
  const colors = useColors();

  return (
    <View>
      {/* Score ring */}
      <View style={styles.ringSection}>
        <ScoreRing score={result.score} size={130} />
        <Text style={[styles.scoreCaption, { color: colors.mutedForeground }]}>Score global de communication</Text>
      </View>

      {/* Sub-scores */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Dimensions</Text>
        <SubScoreBar label="Respect" value={result.subScores.respect} />
        <SubScoreBar label="Empathie" value={result.subScores.empathy} />
        <SubScoreBar label="Honnêteté" value={result.subScores.honesty} />
        <SubScoreBar label="Limites" value={result.subScores.limits} />
        <SubScoreBar label="Positivité" value={result.subScores.positivity} />
      </View>

      {/* Red flags */}
      {result.redFlags.length > 0 && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Signaux d'alerte</Text>
          {result.redFlags.map((flag, i) => (
            <View key={i} style={[styles.flagRow, { borderColor: colors.border }]}>
              <View style={[styles.severityBadge, { backgroundColor: SEVERITY_COLORS[flag.severity] + '22' }]}>
                <Text style={[styles.severityText, { color: SEVERITY_COLORS[flag.severity] }]}>
                  {SEVERITY_LABELS[flag.severity]}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.flagType, { color: colors.foreground }]}>{flag.type}</Text>
                <Text style={[styles.flagContext, { color: colors.mutedForeground }]}>{flag.context}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Green flags */}
      {result.greenFlags.length > 0 && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Points positifs</Text>
          {result.greenFlags.map((flag, i) => (
            <View key={i} style={styles.greenFlagRow}>
              <Text style={{ color: '#4ade80', fontSize: 16 }}>✓</Text>
              <Text style={[styles.greenFlagText, { color: colors.foreground }]}>{flag}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Summary */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Résumé</Text>
        <Text style={[styles.summaryText, { color: colors.mutedForeground }]}>{result.summary}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ringSection: { alignItems: 'center', marginVertical: 24 },
  scoreNumber: { fontSize: 42, fontFamily: 'Inter_700Bold', lineHeight: 50 },
  scoreLabel: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  scoreCaption: { marginTop: 12, fontSize: 13, fontFamily: 'Inter_400Regular' },
  section: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  subScoreRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  subLabel: { width: 80, fontSize: 13, fontFamily: 'Inter_400Regular' },
  barTrack: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  subValue: { width: 28, fontSize: 12, textAlign: 'right', fontFamily: 'Inter_500Medium' },
  flagRow: { flexDirection: 'row', gap: 10, paddingTop: 8, borderTopWidth: 1, alignItems: 'flex-start' },
  severityBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start', marginTop: 2 },
  severityText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  flagType: { fontSize: 14, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  flagContext: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  greenFlagRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  greenFlagText: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  summaryText: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 22 },
});
