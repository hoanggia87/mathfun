import React, { useCallback } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Stars } from '@/components/Stars';
import { ChunkyButton, Panel, Screen, TitleText } from '@/components/ui';
import { feedbackResult } from '@/lib/audio';
import { useSessionStore } from '@/store/sessionStore';
import { centerText, colors, fonts, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Result'>;
type Rt = RouteProp<RootStackParamList, 'Result'>;

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} giây`;
  return `${m} phút ${s} giây`;
}

const PRAISE = ['Tuyệt vời!', 'Giỏi quá!', 'Làm tốt lắm!', 'Cố lên nhé!'];

function pickPraise(stars: number): string {
  if (stars === 3) return PRAISE[0];
  if (stars === 2) return PRAISE[1];
  if (stars === 1) return PRAISE[2];
  return PRAISE[3];
}

export function ResultScreen() {
  const nav = useNavigation<Nav>();
  const route = useRoute<Rt>();
  const result = useSessionStore((s) => s.lastResult);

  useFocusEffect(
    useCallback(() => {
      feedbackResult();
      const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
      return () => sub.remove();
    }, []),
  );

  if (!result || result.id !== route.params.sessionId) {
    return (
      <Screen back={false}>
        <Panel style={{ alignItems: 'center', gap: spacing.md, marginTop: spacing.xl }}>
          <Text style={styles.label}>Không có dữ liệu kết quả.</Text>
          <ChunkyButton title="Về trang chủ" onPress={() => nav.popToTop()} />
        </Panel>
      </Screen>
    );
  }

  const accuracy = Math.round((result.correctCount / result.totalQuestions) * 100);

  return (
    <Screen back={false} center contentStyle={{ gap: 18 }}>
      <View style={{ marginTop: spacing.lg }}>
        <TitleText text="HOÀN THÀNH!" size={46} />
        <TitleText text={pickPraise(result.stars).toUpperCase()} size={22} color={colors.ink} />
      </View>

      <Panel padding={20} style={{ alignItems: 'center', gap: 14 }}>
        <Stars stars={result.stars} size={54} />
        <Text style={styles.big}>
          {result.correctCount}/{result.totalQuestions} câu đúng ngay
        </Text>
        <View style={styles.accTrack}>
          <View style={[styles.accFill, { width: `${Math.max(accuracy, 4)}%` }]} />
        </View>
        <Text style={styles.label}>Độ chính xác {accuracy}%</Text>
      </Panel>

      {result.spinsEarned > 0 && (
        <Panel fill={colors.orange} style={styles.spinBadge}>
          <Text style={styles.spinText}>+{result.spinsEarned} lượt quay may mắn!</Text>
        </Panel>
      )}

      <Panel>
        <StatRow label="Số lần sai" value={String(result.wrongAttempts)} />
        <StatRow label="Để dành làm sau" value={String(result.skippedCount)} />
        <StatRow label="Đúng liên tiếp nhiều nhất" value={String(result.bestStreak)} />
        <StatRow label="Thời gian" value={fmtTime(result.durationSeconds)} last />
      </Panel>

      <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
        {result.spinsEarned > 0 && (
          <ChunkyButton variant="accent" size="lg" title="Quay ngay" onPress={() => nav.replace('Wheel')} />
        )}
        <ChunkyButton
          variant={result.spinsEarned > 0 ? 'plain' : 'primary'}
          size="lg"
          title="Làm bài khác"
          onPress={() => nav.popToTop()}
        />
      </View>
    </Screen>
  );
}

function StatRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.statRow, !last && styles.statDivider]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  big: { fontFamily: fonts.extra, fontSize: 26, lineHeight: 32, color: colors.ink, textAlign: 'center' },
  label: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.inkSoft },
  value: { fontFamily: fonts.extra, fontSize: 19, lineHeight: 24, color: colors.green },
  accTrack: { alignSelf: 'stretch', height: 14, borderRadius: 7, backgroundColor: colors.creamDark, overflow: 'hidden' },
  accFill: { height: 14, borderRadius: 7, backgroundColor: colors.green },
  spinBadge: { alignItems: 'center', paddingVertical: 14 },
  spinText: { fontFamily: fonts.extra, fontSize: 22, lineHeight: 28, color: colors.white, ...centerText(22, 28) },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  statDivider: { borderBottomWidth: 1.5, borderBottomColor: colors.creamDark },
});
