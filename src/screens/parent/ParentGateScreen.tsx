import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { PinDots, PinPad } from '@/components/PinPad';
import { Panel, Screen, TitleText } from '@/components/ui';
import { getParentPin } from '@/lib/db/settings';
import { feedbackTap, feedbackWrong } from '@/lib/audio';
import { colors, fonts, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ParentGate'>;
type Rt = RouteProp<RootStackParamList, 'ParentGate'>;

export function ParentGateScreen() {
  const nav = useNavigation<Nav>();
  const { next } = useRoute<Rt>().params;
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onDigit = async (d: string) => {
    feedbackTap();
    if (pin.length >= 4) return;
    const newPin = pin + d;
    setPin(newPin);
    setError(null);
    if (newPin.length === 4) {
      const stored = await getParentPin();
      if (newPin === stored) {
        nav.replace(next as any);
      } else {
        feedbackWrong();
        setError('PIN không đúng');
        setTimeout(() => setPin(''), 600);
      }
    }
  };

  const onBack = () => {
    feedbackTap();
    setPin((p) => p.slice(0, -1));
  };

  return (
    <Screen title="Phụ huynh" center contentStyle={{ alignItems: 'center', gap: 18 }}>
      <View style={{ marginTop: spacing.sm }}>
        <TitleText text="KHU PHỤ HUYNH" size={34} />
      </View>
      <Panel style={{ alignItems: 'center', gap: 14, alignSelf: 'stretch' }}>
        <Text style={styles.sub}>Nhập PIN 4 số để tiếp tục{'\n'}(mặc định: 1234)</Text>
        <PinDots length={pin.length} error={!!error} />
        <Text style={[styles.error, { opacity: error ? 1 : 0 }]}>{error ?? ' '}</Text>
      </Panel>
      <PinPad onDigit={onDigit} onBack={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sub: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: colors.inkSoft, textAlign: 'center' },
  error: { fontFamily: fonts.extra, fontSize: 16, lineHeight: 20, color: colors.coral },
});
