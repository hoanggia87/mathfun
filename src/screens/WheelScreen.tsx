import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { ChunkyButton, Panel, Pill, Screen, TitleText } from '@/components/ui';
import { LuckyWheel, type WheelHandle, type WheelSegmentData } from '@/components/LuckyWheel';
import { listWheelSegments } from '@/lib/db/rewards';
import { addPoints, consumePendingSpin, getProfile } from '@/lib/db/profiles';
import { useProfileStore } from '@/store/profileStore';
import { feedbackCorrect, feedbackTap, feedbackWin } from '@/lib/audio';
import { colors, fonts, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Wheel'>;

export function WheelScreen() {
  const nav = useNavigation<Nav>();
  const profile = useProfileStore((s) => s.current);
  const setCurrent = useProfileStore((s) => s.setCurrent);
  const updateCurrent = useProfileStore((s) => s.updateCurrent);

  const [segments, setSegments] = useState<WheelSegmentData[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [lastWin, setLastWin] = useState<number | null>(null);
  const wheelRef = useRef<WheelHandle>(null);

  const spinsLeft = profile?.pendingSpins ?? 0;
  const { width: screenW } = useWindowDimensions();

  useEffect(() => {
    (async () => {
      const segs = await listWheelSegments();
      setSegments(segs.map((s) => ({ points: s.points, color: s.color })));
    })();
  }, []);

  const startSpin = () => {
    if (spinning || spinsLeft <= 0 || !wheelRef.current) return;
    feedbackTap();
    setLastWin(null);
    setSpinning(true);
    wheelRef.current.spin();
  };

  const handleResult = async (_idx: number, points: number) => {
    feedbackWin();
    feedbackCorrect();
    if (!profile) return;
    const newPending = await consumePendingSpin(profile.id);
    await addPoints(profile.id, points);
    const refreshed = await getProfile(profile.id);
    if (refreshed) setCurrent(refreshed);
    else updateCurrent({ pendingSpins: newPending });
    setLastWin(points);
    setSpinning(false);
  };

  const wheelSize = Math.min(screenW - 88, 380);

  return (
    <Screen title="" back center right={<Pill text={`★ ${profile?.totalPoints ?? 0}`} />} contentStyle={{ gap: 16 }}>
      <TitleText text="VÒNG QUAY MAY MẮN" size={30} />

      <Panel padding={14} style={{ alignItems: 'center', gap: 6 }}>
        <Text style={styles.left}>
          Còn <Text style={{ color: colors.green }}>{spinsLeft}</Text> lượt quay
        </Text>
        {segments.length > 0 && (
          <Pressable
            onPress={startSpin}
            disabled={spinning || spinsLeft <= 0}
            accessibilityRole="button"
            accessibilityLabel="Bấm để quay"
          >
            <LuckyWheel ref={wheelRef} segments={segments} size={wheelSize} onResult={handleResult} />
          </Pressable>
        )}
        <Text style={styles.hint}>
          {spinning ? 'Đang quay...' : spinsLeft > 0 ? 'Bấm vào vòng quay để quay' : 'Hết lượt quay rồi. Làm bài đạt sao để có thêm nhé!'}
        </Text>
      </Panel>

      {lastWin !== null && (
        <Panel fill={colors.greenSoft} style={{ alignItems: 'center' }}>
          <Text style={styles.left}>Nhận được</Text>
          <Text style={styles.winPoints}>+{lastWin} điểm</Text>
        </Panel>
      )}

      {spinsLeft > 0 && !spinning ? (
        <ChunkyButton variant="accent" size="lg" title="Quay!" silent onPress={startSpin} />
      ) : null}
      <ChunkyButton variant="plain" title="Đổi quà" onPress={() => nav.navigate('Rewards')} />
      <ChunkyButton variant="plain" title="Về trang chủ" onPress={() => nav.navigate('Home')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  left: { fontFamily: fonts.extra, fontSize: 19, lineHeight: 25, color: colors.ink, textAlign: 'center' },
  hint: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.inkSoft, textAlign: 'center', paddingHorizontal: spacing.sm },
  winPoints: { fontFamily: fonts.extra, fontSize: 46, lineHeight: 56, color: colors.green },
});
