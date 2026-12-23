import React, { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { ChunkyButton, Panel, Pill, ProgressBar, Screen, TitleText } from '@/components/ui';
import { listRewards, recordRedemption, type Reward } from '@/lib/db/rewards';
import { addPoints, getProfile } from '@/lib/db/profiles';
import { useProfileStore } from '@/store/profileStore';
import { feedbackCorrect, feedbackWrong } from '@/lib/audio';
import { colors, fonts, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';
import { useSyncStore } from '@/lib/sync/cloudSync';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Rewards'>;

export function RewardsScreen() {
  const nav = useNavigation<Nav>();
  const profile = useProfileStore((s) => s.current);
  const setCurrent = useProfileStore((s) => s.setCurrent);
  const [rewards, setRewards] = useState<Reward[]>([]);

  const syncVersion = useSyncStore((st) => st.version);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const r = await listRewards();
        if (alive) setRewards(r);
      })();
      return () => {
        alive = false;
      };
    }, [syncVersion])
  );

  const handleRedeem = (r: Reward) => {
    if (!profile) return;
    if (profile.totalPoints < r.cost) {
      feedbackWrong();
      Alert.alert('Chưa đủ điểm', `Cần ${r.cost} điểm, bạn hiện có ${profile.totalPoints} điểm.`);
      return;
    }
    Alert.alert('Đổi quà?', `Đổi "${r.name}" với ${r.cost} điểm?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đổi',
        onPress: async () => {
          await addPoints(profile.id, -r.cost);
          await recordRedemption(profile.id, r);
          const refreshed = await getProfile(profile.id);
          if (refreshed) setCurrent(refreshed);
          feedbackCorrect();
          Alert.alert('Đổi quà thành công', `Bạn đã đổi "${r.name}". Hãy báo phụ huynh để nhận quà nhé!`);
        },
      },
    ]);
  };

  const points = profile?.totalPoints ?? 0;

  return (
    <Screen title="Đổi quà" right={<Pill text={`★ ${points}`} />} contentStyle={{ gap: 14 }}>
      <View style={{ marginVertical: spacing.sm }}>
        <TitleText text="KHO QUÀ" size={40} />
        <TitleText text={`ĐANG CÓ ${points} ĐIỂM`} size={20} color={colors.ink} />
      </View>

      {rewards.map((r) => {
        const canAfford = points >= r.cost;
        return (
          <Panel key={r.id} style={styles.row}>
            <View style={styles.emojiBox}>
              <Text style={styles.emoji}>{r.emoji}</Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.name} numberOfLines={2}>
                {r.name}
              </Text>
              <Text style={styles.cost}>★ {r.cost} điểm</Text>
              {!canAfford && <ProgressBar value={points / r.cost} color={colors.orange} height={8} />}
            </View>
            <ChunkyButton
              variant={canAfford ? 'primary' : 'option'}
              size="sm"
              capsule
              title={canAfford ? 'Đổi' : `Còn ${r.cost - points}`}
              silent={!canAfford}
              onPress={() => handleRedeem(r)}
            />
          </Panel>
        );
      })}

      {rewards.length === 0 && (
        <Panel>
          <Text style={styles.empty}>Chưa có quà. Phụ huynh hãy thêm quà trong phần Phụ huynh nhé!</Text>
        </Panel>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  emojiBox: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 34, lineHeight: 42 },
  name: { fontFamily: fonts.extra, fontSize: 19, lineHeight: 24, color: colors.ink },
  cost: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: colors.orangeDark },
  empty: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.inkSoft, textAlign: 'center' },
});
