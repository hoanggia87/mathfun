import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Avatar } from '@/components/Avatar';
import { ChunkyButton, Panel, Pill, Screen, TitleText } from '@/components/ui';
import { listProfiles, type Profile } from '@/lib/db/profiles';
import { feedbackTap } from '@/lib/audio';
import { useProfileStore } from '@/store/profileStore';
import { centerText, colors, fonts, OUTLINE, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';
import { useSyncStore } from '@/lib/sync/cloudSync';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Profiles'>;

export function ProfilesScreen() {
  const nav = useNavigation<Nav>();
  const setCurrent = useProfileStore((s) => s.setCurrent);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const { width } = useWindowDimensions();

  const syncVersion = useSyncStore((st) => st.version);
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const list = await listProfiles();
        if (!cancelled) {
          setProfiles(list);
          setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [syncVersion])
  );

  const handleSelect = (p: Profile) => {
    feedbackTap();
    setCurrent(p);
    nav.navigate('Home');
  };

  const columns = width >= 700 ? 3 : 2;

  return (
    <Screen back={false} contentStyle={{ gap: 18 }}>
      <View style={{ marginTop: spacing.lg, gap: 2 }}>
        <TitleText text="VUI HỌC TOÁN" size={44} />
        <TitleText text="ÔN TOÁN TIỂU HỌC LỚP 1–5" size={20} color={colors.ink} />
      </View>

      <HeroCard />

      <Text style={styles.prompt}>Hôm nay ai học nào?</Text>

      <View style={styles.grid}>
        {!loading &&
          profiles.map((p) => (
            <ProfileTile
              key={p.id}
              profile={p}
              onPress={() => handleSelect(p)}
              basis={columns === 3 ? '31%' : '47%'}
            />
          ))}
      </View>

      <View style={{ flexGrow: 1 }} />
      <ChunkyButton
        variant="plain"
        size="sm"
        capsule
        icon="lock-closed"
        title="Phụ huynh"
        onPress={() => nav.navigate('ParentGate', { next: 'ParentSettings' })}
        style={{ alignSelf: 'center', marginTop: spacing.sm }}
      />
    </Screen>
  );
}

/** Thẻ minh hoạ giống màn làm bài: 12 + 7 = ? và chuỗi chấm tròn. */
function HeroCard() {
  return (
    <Panel padding={18} style={{ alignItems: 'center', gap: 12 }}>
      <View style={styles.heroHead}>
        <Text style={styles.heroLabel}>Cộng trong phạm vi 20</Text>
        <Text style={[styles.heroLabel, { color: colors.green }]}>Lớp 1–5</Text>
      </View>
      <View style={styles.eqRow} accessible={false} importantForAccessibility="no-hide-descendants">
        <Text style={styles.eq}>12</Text>
        <Text style={[styles.eq, { color: colors.green }]}>+</Text>
        <Text style={styles.eq}>7</Text>
        <Text style={[styles.eq, { color: colors.green }]}>=</Text>
        <View style={styles.slot}>
          <Text style={[styles.eq, { color: colors.ochre }]}>?</Text>
        </View>
      </View>
      <View style={styles.dots}>
        {Array.from({ length: 19 }).map((_, i) => (
          <View
            key={i}
            style={[styles.dot, { backgroundColor: i < 12 ? colors.green : colors.orange }]}
          />
        ))}
      </View>
    </Panel>
  );
}

function ProfileTile({ profile, onPress, basis }: { profile: Profile; onPress: () => void; basis: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${profile.name}, lớp ${profile.grade}, ${profile.totalPoints} điểm`}
      style={{ width: basis as any, paddingBottom: 5 }}
    >
      {({ pressed }) => (
        <>
          <View style={[StyleSheet.absoluteFillObject, styles.tileEdge]} />
          <View style={[styles.tile, { transform: [{ translateY: pressed ? 5 : 0 }] }]}>
            <Avatar uri={profile.avatarUri} name={profile.name} size={84} />
            <Text style={styles.tileName} numberOfLines={1}>
              {profile.name}
            </Text>
            <View style={styles.tilePills}>
              <Pill text={`Lớp ${profile.grade}`} color={colors.green} textColor={colors.white} />
              <Pill text={`★ ${profile.totalPoints}`} />
            </View>
            {profile.pendingSpins > 0 && (
              <Text style={styles.spinText}>{profile.pendingSpins} lượt quay đang chờ</Text>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heroHead: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
  heroLabel: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: colors.ink },
  eqRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  eq: { fontFamily: fonts.extra, fontSize: 46, lineHeight: 56, color: colors.ink, ...centerText(46, 56) },
  slot: {
    width: 70,
    height: 60,
    borderRadius: 14,
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: colors.ochre,
    backgroundColor: 'rgba(252,227,189,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.white,
    maxWidth: 260,
  },
  dot: { width: 16, height: 16, borderRadius: 8 },
  prompt: {
    fontFamily: fonts.extra,
    fontSize: 22,
    lineHeight: 28,
    color: colors.ink,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center' },
  tileEdge: { top: 5, borderRadius: 26, backgroundColor: colors.ink },
  tile: {
    flexGrow: 1,
    backgroundColor: colors.cream,
    borderRadius: 26,
    borderWidth: OUTLINE,
    borderColor: colors.ink,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    gap: 6,
  },
  tileName: { fontFamily: fonts.extra, fontSize: 22, lineHeight: 28, color: colors.ink },
  tilePills: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  spinText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: colors.orangeDark },
});
