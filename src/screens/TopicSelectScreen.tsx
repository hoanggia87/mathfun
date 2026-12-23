import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { ChunkyButton, Panel, PanelTitle, Screen } from '@/components/ui';
import { topicsForGradeSemester } from '@/lib/questions/curriculum';
import { centerText, colors, fonts, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'TopicSelect'>;
type Rt = RouteProp<RootStackParamList, 'TopicSelect'>;

const COUNT_OPTIONS = [10, 20, 50, 100];

export function TopicSelectScreen() {
  const nav = useNavigation<Nav>();
  const { grade, semester } = useRoute<Rt>().params;
  const allTopics = useMemo(() => topicsForGradeSemester(grade, semester), [grade, semester]);

  const [selected, setSelected] = useState<Set<string>>(() => new Set(allTopics.map((t) => t.key)));
  const [count, setCount] = useState(20);

  const toggle = (key: string) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const start = () => {
    const topics = allTopics.filter((t) => selected.has(t.key)).map((t) => t.key);
    if (topics.length === 0) return;
    nav.navigate('Practice', { grade, semester, topics, count });
  };

  const semLabel = semester === 'all' ? 'cả năm' : `học kỳ ${semester}`;

  return (
    <Screen
      title="Chọn dạng bài"
      footer={
        <>
          <Text style={styles.summary}>
            Lớp {grade} · {semLabel} · {selected.size} dạng bài · {count} câu
          </Text>
          <ChunkyButton title="Bắt đầu" size="lg" onPress={start} disabled={selected.size === 0} />
        </>
      }
    >
      <Panel>
        <PanelTitle>Dạng bài lớp {grade}</PanelTitle>
        <View style={styles.topicGrid}>
          {allTopics.map((t) => {
            const isOn = selected.has(t.key);
            return (
              <ChunkyButton
                key={t.key}
                variant={isOn ? 'optionOn' : 'option'}
                size="sm"
                align="left"
                depth={4}
                onPress={() => toggle(t.key)}
                accessibilityLabel={`${t.label}${isOn ? ', đã chọn' : ''}`}
                style={styles.topicItem}
              >
                <View style={styles.topicRow}>
                  <Text style={styles.topicEmoji}>{t.emoji}</Text>
                  <Text style={[styles.topicLabel, isOn && { color: colors.white }]} numberOfLines={2}>
                    {t.label}
                  </Text>
                  {isOn && <Ionicons name="checkmark-circle" size={20} color={colors.white} />}
                </View>
              </ChunkyButton>
            );
          })}
        </View>
        {allTopics.length === 0 ? (
          <Text style={styles.empty}>Lớp này chưa có dạng bài cho học kỳ đã chọn. Vui lòng quay lại.</Text>
        ) : (
          <View style={styles.smallRow}>
            <ChunkyButton
              variant="option"
              size="sm"
              depth={3}
              capsule
              title="Chọn hết"
              onPress={() => setSelected(new Set(allTopics.map((t) => t.key)))}
            />
            <ChunkyButton
              variant="option"
              size="sm"
              depth={3}
              capsule
              title="Bỏ chọn"
              onPress={() => setSelected(new Set())}
            />
          </View>
        )}
      </Panel>

      <Panel>
        <PanelTitle>Số câu mỗi lượt</PanelTitle>
        <View style={styles.countRow}>
          {COUNT_OPTIONS.map((c) => (
            <ChunkyButton
              key={c}
              variant={count === c ? 'optionOn' : 'option'}
              size="md"
              depth={4}
              capsule
              title={String(c)}
              accessibilityLabel={`${c} câu`}
              onPress={() => setCount(c)}
              style={{ flexGrow: 1, flexBasis: 60 }}
            />
          ))}
        </View>
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topicGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  topicItem: { flexGrow: 1, flexBasis: 150, maxWidth: '100%' },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 34 },
  topicEmoji: { fontSize: 20 },
  topicLabel: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
    ...centerText(16, 20),
  },
  smallRow: { flexDirection: 'row', gap: 8, marginTop: spacing.sm + 2 },
  countRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  empty: { fontFamily: fonts.semibold, fontSize: 16, color: colors.inkSoft, textAlign: 'center', padding: spacing.md },
  summary: {
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 20,
    color: colors.ink,
    textAlign: 'center',
  },
});
