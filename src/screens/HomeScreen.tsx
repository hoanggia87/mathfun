import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Avatar } from '@/components/Avatar';
import { ChunkyButton, Panel, Pill, Screen, TitleText } from '@/components/ui';
import { useProfileStore } from '@/store/profileStore';
import { colors, fonts, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

export function HomeScreen() {
  const nav = useNavigation<Nav>();
  const profile = useProfileStore((s) => s.current);

  if (!profile) {
    return (
      <Screen title="" back>
        <Panel style={{ alignItems: 'center', gap: spacing.md, marginTop: spacing.xl }}>
          <Text style={styles.muted}>Chưa chọn hồ sơ.</Text>
          <ChunkyButton title="Chọn hồ sơ" onPress={() => nav.popToTop()} />
        </Panel>
      </Screen>
    );
  }

  const spins = profile.pendingSpins;

  return (
    <Screen
      title=""
      back
      center
      onBack={() => nav.popToTop()}
      right={<Pill text={`★ ${profile.totalPoints} điểm`} />}
      contentStyle={{ gap: 18 }}
    >
      <View style={{ gap: 2 }}>
        <TitleText text={`CHÀO ${profile.name.toUpperCase()}!`} size={38} />
        <TitleText text="HÔM NAY ÔN TOÁN NHÉ" size={20} color={colors.ink} />
      </View>

      <Panel padding={18} style={styles.hero}>
        <Avatar uri={profile.avatarUri} name={profile.name} size={92} />
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={styles.name} numberOfLines={1}>
            {profile.name}
          </Text>
          <View style={styles.pills}>
            <Pill text={`Lớp ${profile.grade}`} color={colors.green} textColor={colors.white} />
            <Pill text={`★ ${profile.totalPoints}`} />
            {spins > 0 && <Pill text={`${spins} lượt quay`} color={colors.orange} textColor={colors.white} />}
          </View>
        </View>
      </Panel>

      <ChunkyButton
        variant="primary"
        size="lg"
        align="left"
        title="Làm bài"
        subtitle={`Toán lớp ${profile.grade}: chọn học kỳ và dạng bài`}
        onPress={() => nav.navigate('Semester', { grade: profile.grade })}
      />
      <ChunkyButton
        variant="accent"
        size="lg"
        align="left"
        title="Vòng quay may mắn"
        subtitle={spins > 0 ? `Đang có ${spins} lượt quay` : 'Làm bài đạt sao để có lượt quay'}
        onPress={() => nav.navigate('Wheel')}
      />
      <ChunkyButton
        variant="plain"
        size="lg"
        align="left"
        title="Đổi quà"
        subtitle="Dùng điểm đổi quà phụ huynh đặt"
        onPress={() => nav.navigate('Rewards')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { fontFamily: fonts.semibold, fontSize: 17, color: colors.inkSoft },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  name: { fontFamily: fonts.extra, fontSize: 28, lineHeight: 34, color: colors.ink },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
