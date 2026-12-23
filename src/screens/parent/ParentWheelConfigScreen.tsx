import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { Button } from '@/components/Button';
import { wheelColor } from '@/components/LuckyWheel';
import { CircleButton, Panel, Screen } from '@/components/ui';
import { listWheelSegments, replaceWheelSegments } from '@/lib/db/rewards';
import { colors, fonts, OUTLINE, radius, spacing, typography } from '@/theme';

const PALETTE: readonly string[] = colors.festive;

type Segment = { points: string; color: string };

export function ParentWheelConfigScreen() {
  const [segments, setSegments] = useState<Segment[]>([]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const segs = await listWheelSegments();
        setSegments(segs.map((s) => ({ points: String(s.points), color: wheelColor(s.color) })));
      })();
    }, [])
  );

  const updateSeg = (i: number, patch: Partial<Segment>) => {
    setSegments((s) => s.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  };

  const addSeg = () => {
    if (segments.length >= 8) {
      Alert.alert('Tối đa 8 ô', 'Vòng quay chỉ có tối đa 8 ô.');
      return;
    }
    setSegments((s) => [...s, { points: '10', color: PALETTE[s.length % PALETTE.length] }]);
  };

  const removeSeg = (i: number) => {
    if (segments.length <= 4) {
      Alert.alert('Tối thiểu 4 ô', 'Vòng quay cần ít nhất 4 ô.');
      return;
    }
    setSegments((s) => s.filter((_, idx) => idx !== i));
  };

  const handleSave = async () => {
    const parsed = segments.map((s) => ({ points: parseInt(s.points, 10) || 0, color: s.color }));
    if (parsed.some((s) => s.points <= 0)) {
      Alert.alert('Lỗi', 'Mỗi ô phải có điểm > 0.');
      return;
    }
    await replaceWheelSegments(parsed);
    Alert.alert('Đã lưu', 'Cấu hình vòng quay đã được cập nhật.');
  };

  return (
    <Screen
      title="Vòng quay"
      footer={<Button title="Lưu cấu hình" onPress={handleSave} size="lg" fullWidth />}
      contentStyle={{ gap: 12 }}
    >
      <Text style={styles.intro}>Từ 4 đến 8 ô. Mỗi ô có điểm thưởng và màu riêng.</Text>

      {segments.map((s, i) => (
        <Panel key={i} style={styles.row}>
          <View style={[styles.colorSwatch, { backgroundColor: s.color }]}>
            <Text style={styles.swatchText}>{i + 1}</Text>
          </View>
          <View style={{ gap: 2 }}>
            <Text style={styles.label}>Điểm</Text>
            <TextInput
              value={s.points}
              onChangeText={(v) => updateSeg(i, { points: v.replace(/[^0-9]/g, '') })}
              keyboardType="number-pad"
              style={styles.input}
              maxLength={4}
              accessibilityLabel={`Điểm ô ${i + 1}`}
            />
          </View>
          <View style={styles.colorPicker}>
            {PALETTE.map((c) => (
              <Pressable
                key={c}
                onPress={() => updateSeg(i, { color: c })}
                accessibilityLabel={`Màu ${c}`}
                style={[styles.colorDot, { backgroundColor: c }, s.color === c && styles.colorDotOn]}
              />
            ))}
          </View>
          <CircleButton icon="trash" label={`Xoá ô ${i + 1}`} onPress={() => removeSeg(i)} size={38} color={colors.coralSoft} iconColor={colors.coral} />
        </Panel>
      ))}

      <Button title="+ Thêm ô" onPress={addSeg} variant="ghost" size="md" fullWidth disabled={segments.length >= 8} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.ink, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  colorSwatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: OUTLINE,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchText: { fontFamily: fonts.extra, fontSize: 18, lineHeight: 23, color: colors.white },
  label: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: colors.inkSoft },
  input: {
    ...typography.body,
    fontFamily: fonts.extra,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.ink,
    paddingVertical: 6,
    width: 68,
    textAlign: 'center',
    color: colors.ink,
  },
  colorPicker: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  colorDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(38,43,40,0.3)' },
  colorDotOn: { borderWidth: 3, borderColor: colors.ink },
});
