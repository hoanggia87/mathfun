import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { ChunkyButton, Screen } from '@/components/ui';
import { centerText, colors, fonts } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ParentSettings'>;
type IconName = React.ComponentProps<typeof Ionicons>['name'];

const ITEMS: { route: keyof RootStackParamList; icon: IconName; title: string; sub: string }[] = [
  { route: 'ParentProfilesEdit', icon: 'people', title: 'Hồ sơ học sinh', sub: 'Thêm, sửa, xoá hồ sơ và lớp học' },
  { route: 'ParentRewardsEdit', icon: 'gift', title: 'Danh sách quà', sub: 'Thêm, sửa, xoá quà và số điểm' },
  { route: 'ParentWheelConfig', icon: 'sync-circle', title: 'Vòng quay', sub: 'Điểm thưởng và màu từng ô' },
  { route: 'ParentHistory', icon: 'stats-chart', title: 'Lịch sử bài làm', sub: 'Xem tiến độ của từng học sinh' },
  { route: 'ParentPin', icon: 'key', title: 'Đổi PIN', sub: 'Mã bảo vệ khu phụ huynh' },
];

export function ParentSettingsScreen() {
  const nav = useNavigation<Nav>();

  return (
    <Screen title="Phụ huynh" contentStyle={{ gap: 12 }}>
      {ITEMS.map((it) => (
        <ChunkyButton key={it.route} variant="plain" align="left" onPress={() => nav.navigate(it.route as any)}
          accessibilityLabel={`${it.title}. ${it.sub}`}>
          <View style={styles.row}>
            <View style={styles.iconBox}>
              <Ionicons name={it.icon} size={26} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{it.title}</Text>
              <Text style={styles.sub}>{it.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={colors.ink} />
          </View>
        </ChunkyButton>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.extra, fontSize: 19, lineHeight: 24, color: colors.ink, ...centerText(19, 24) },
  sub: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: colors.inkSoft, ...centerText(14, 19) },
});
