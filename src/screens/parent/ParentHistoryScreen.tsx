import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { Avatar } from '@/components/Avatar';
import { Panel, Screen, StarsRow } from '@/components/ui';
import { getTopic } from '@/lib/questions/curriculum';
import { listProfiles, type Profile } from '@/lib/db/profiles';
import { listSessionsByProfile, type SessionRecord } from '@/lib/db/sessions';
import { centerText, colors, fonts, spacing } from '@/theme';
import { useSyncStore } from '@/lib/sync/cloudSync';

function fmtDate(ts: number) {
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${min}`;
}

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}p ${s}s`;
}

export function ParentHistoryScreen() {
  const [data, setData] = useState<{ profile: Profile; sessions: SessionRecord[] }[]>([]);

  const syncVersion = useSyncStore((st) => st.version);
  useFocusEffect(
    useCallback(() => {
      (async () => {
        const profiles = await listProfiles();
        const out = await Promise.all(
          profiles.map(async (p) => ({
            profile: p,
            sessions: await listSessionsByProfile(p.id, 30),
          }))
        );
        setData(out);
      })();
    }, [syncVersion])
  );

  return (
    <Screen title="Lịch sử bài làm" contentStyle={{ gap: 14 }}>
      {data.map(({ profile, sessions }) => (
        <Panel key={profile.id} style={{ gap: 4 }}>
          <View style={styles.profileHeader}>
            <Avatar uri={profile.avatarUri} name={profile.name} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{profile.name}</Text>
              <Text style={styles.meta}>
                Lớp {profile.grade} · {sessions.length} lần làm bài · ★ {profile.totalPoints} điểm
              </Text>
            </View>
          </View>

          {sessions.length === 0 && <Text style={styles.empty}>Chưa có lịch sử</Text>}

          {sessions.map((s, i) => {
            const acc = Math.round((s.correctCount / s.totalQuestions) * 100);
            const topicNames = s.topics.map((k) => getTopic(k)?.label).filter(Boolean);
            const title =
              topicNames.length === 1 ? topicNames[0] : `${topicNames.length || s.topics.length} dạng bài`;
            return (
              <View key={s.id} style={[styles.sessionRow, i > 0 && styles.divider]}>
                <View style={[styles.accBadge, { backgroundColor: acc >= 90 ? colors.green : acc >= 50 ? colors.orange : colors.coral }]}>
                  <Text style={styles.accText}>{acc}%</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sessionTitle} numberOfLines={1}>
                    {title} · {s.totalQuestions} câu
                  </Text>
                  <Text style={styles.meta}>
                    {fmtDate(s.createdAt)} · {fmtDuration(s.durationSeconds)}
                  </Text>
                </View>
                <StarsRow count={s.stars} size={18} />
              </View>
            );
          })}
        </Panel>
      ))}

      {data.length === 0 && (
        <Panel>
          <Text style={styles.empty}>Chưa có hồ sơ nào</Text>
        </Panel>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.sm,
    marginBottom: spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
  },
  name: { fontFamily: fonts.extra, fontSize: 20, lineHeight: 26, color: colors.ink },
  meta: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  empty: { fontFamily: fonts.semibold, fontSize: 16, color: colors.inkSoft, textAlign: 'center', padding: spacing.md },
  sessionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 },
  divider: { borderTopWidth: 1.5, borderTopColor: colors.creamDark },
  accBadge: { width: 52, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  accText: { fontFamily: fonts.extra, fontSize: 15, lineHeight: 20, color: colors.white, ...centerText(15, 20) },
  sessionTitle: { fontFamily: fonts.extra, fontSize: 16, lineHeight: 21, color: colors.ink },
});
