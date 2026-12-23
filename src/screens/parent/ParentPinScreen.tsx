import React, { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { PinDots, PinPad } from '@/components/PinPad';
import { Panel, Screen } from '@/components/ui';
import { setParentPin } from '@/lib/db/settings';
import { feedbackTap } from '@/lib/audio';
import { colors, fonts } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ParentPin'>;

export function ParentPinScreen() {
  const nav = useNavigation<Nav>();
  const [step, setStep] = useState<'new' | 'confirm'>('new');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const onDigit = (d: string) => {
    feedbackTap();
    if (step === 'new') {
      if (newPin.length < 4) {
        const np = newPin + d;
        setNewPin(np);
        if (np.length === 4) setTimeout(() => setStep('confirm'), 200);
      }
    } else {
      if (confirmPin.length < 4) {
        const cp = confirmPin + d;
        setConfirmPin(cp);
        if (cp.length === 4) {
          setTimeout(async () => {
            if (cp === newPin) {
              await setParentPin(cp);
              Alert.alert('Đã đổi PIN', 'PIN mới đã được lưu.', [
                { text: 'OK', onPress: () => nav.goBack() },
              ]);
            } else {
              Alert.alert('PIN không khớp', 'Vui lòng nhập lại từ đầu.');
              setNewPin('');
              setConfirmPin('');
              setStep('new');
            }
          }, 200);
        }
      }
    }
  };

  const onBack = () => {
    feedbackTap();
    if (step === 'new') setNewPin((p) => p.slice(0, -1));
    else setConfirmPin((p) => p.slice(0, -1));
  };

  const currentPin = step === 'new' ? newPin : confirmPin;

  return (
    <Screen title="Đổi PIN" center contentStyle={{ alignItems: 'center', gap: 22 }}>
      <Panel style={{ alignItems: 'center', gap: 16, alignSelf: 'stretch' }}>
        <Text style={styles.title}>{step === 'new' ? 'Nhập PIN mới' : 'Nhập lại PIN mới'}</Text>
        <PinDots length={currentPin.length} />
      </Panel>
      <PinPad onDigit={onDigit} onBack={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.extra, fontSize: 24, lineHeight: 30, color: colors.ink },
});
