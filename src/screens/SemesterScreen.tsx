import React from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { View } from 'react-native';

import { ChunkyButton, Screen, TitleText, type ChunkyVariant } from '@/components/ui';
import { topicsForGradeSemester } from '@/lib/questions/curriculum';
import { colors, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';
import type { Semester } from '@/lib/questions/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Semester'>;
type Rt = RouteProp<RootStackParamList, 'Semester'>;

const OPTIONS: { value: Semester | 'all'; label: string; sub: string; variant: ChunkyVariant }[] = [
  { value: 1, label: 'Học kỳ 1', sub: 'Nửa đầu năm học', variant: 'primary' },
  { value: 2, label: 'Học kỳ 2', sub: 'Nửa sau năm học', variant: 'accent' },
  { value: 'all', label: 'Cả năm', sub: 'Ôn toàn bộ chương trình', variant: 'plain' },
];

export function SemesterScreen() {
  const nav = useNavigation<Nav>();
  const { grade } = useRoute<Rt>().params;

  return (
    <Screen title={`Toán lớp ${grade}`} center contentStyle={{ gap: 18 }}>
      <View style={{ marginVertical: spacing.md }}>
        <TitleText text={`LỚP ${grade}`} size={48} />
        <TitleText text="CHỌN HỌC KỲ" size={22} color={colors.ink} />
      </View>
      {OPTIONS.map((opt) => {
        const n = topicsForGradeSemester(grade, opt.value).length;
        return (
          <ChunkyButton
            key={String(opt.value)}
            variant={opt.variant}
            size="lg"
            align="left"
            title={opt.label}
            subtitle={`${opt.sub} · ${n} dạng bài`}
            onPress={() => nav.navigate('TopicSelect', { grade, semester: opt.value })}
          />
        );
      })}
    </Screen>
  );
}
