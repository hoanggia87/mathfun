import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { feedbackTap } from '@/lib/audio';
import { centerText, colors, fonts, OUTLINE, spacing } from '@/theme';

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  allowDecimal?: boolean;
  allowSign?: boolean;
};

/** Bàn phím số chữ to: phím kem viền mực có gờ, phím ✓ xanh cao gấp đôi. */
export function NumberPad({ value, onChange, onSubmit, disabled, allowDecimal = true, allowSign = false }: Props) {
  const handleKey = (k: string) => {
    if (disabled) return;
    feedbackTap();
    if (k === 'OK') {
      if (value.length > 0) onSubmit();
      return;
    }
    if (k === 'BACK') {
      onChange(value.slice(0, -1));
      return;
    }
    if (k === 'CLEAR') {
      onChange('');
      return;
    }
    if (k === '.') {
      if (!allowDecimal || value.includes('.') || value.length === 0) return;
      onChange(value + '.');
      return;
    }
    if (k === '-') {
      if (!allowSign) return;
      if (value.length === 0) onChange('-');
      else if (value === '-') onChange('');
      return;
    }
    if (value.length >= 10) return;
    onChange(value + k);
  };

  // `disabled` (đang hiện đúng/sai) chỉ khoá cả bàn phím, không làm mờ; phím nào không dùng được mới mờ.
  const submitDisabled = value.length === 0;
  const decimalDisabled = !allowDecimal || value.includes('.') || value.length === 0;
  const digit = (d: string, flex = 1) => (
    <Key key={d} label={d} onPress={() => handleKey(d)} flex={flex} />
  );

  return (
    <View style={styles.container} pointerEvents={disabled ? 'none' : 'auto'}>
      <View style={styles.numbersCol}>
        <View style={styles.row}>{['7', '8', '9'].map((d) => digit(d))}</View>
        <View style={styles.row}>{['4', '5', '6'].map((d) => digit(d))}</View>
        <View style={styles.row}>{['1', '2', '3'].map((d) => digit(d))}</View>
        <View style={styles.row}>
          {digit('0', 2)}
          <Key label="." accessibilityLabel="Dấu thập phân" onPress={() => handleKey('.')} disabled={decimalDisabled} />
        </View>
      </View>
      <View style={styles.actionsCol}>
        <Key
          icon={<Ionicons name="backspace-outline" size={30} color={colors.ink} />}
          accessibilityLabel="Xoá một số"
          onPress={() => handleKey('BACK')}
          disabled={value.length === 0}
          bg={colors.orangeSoft}
          flex={0}
        />
        <Key
          label="C"
          accessibilityLabel="Xoá hết"
          onPress={() => handleKey('CLEAR')}
          disabled={value.length === 0}
          bg={colors.coralSoft}
          color={colors.coral}
          flex={0}
        />
        <Key
          icon={<Ionicons name="checkmark-sharp" size={42} color={colors.white} />}
          accessibilityLabel="Nộp đáp án"
          onPress={() => handleKey('OK')}
          disabled={submitDisabled}
          bg={colors.green}
          edge={colors.greenDark}
          stroke={false}
          flex={0}
          tall
        />
      </View>
    </View>
  );
}

const DEPTH = 4;
const KEY_H = 56;
const GAP = 10;

function Key({
  label,
  icon,
  onPress,
  disabled,
  bg = colors.cream,
  edge = colors.ink,
  stroke = true,
  color = colors.ink,
  flex = 1,
  tall = false,
  accessibilityLabel,
}: {
  label?: string;
  icon?: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  bg?: string;
  edge?: string;
  stroke?: boolean;
  color?: string;
  flex?: number;
  /** Phím cao gấp đôi (✓). */
  tall?: boolean;
  accessibilityLabel?: string;
}) {
  const h = tall ? KEY_H * 2 + DEPTH + GAP : KEY_H;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={{ flex, height: h + DEPTH, paddingBottom: DEPTH, opacity: disabled ? 0.4 : 1 }}
    >
      {({ pressed }) => (
        <>
          <View style={[StyleSheet.absoluteFillObject, { top: DEPTH, borderRadius: 18, backgroundColor: edge }]} />
          <View
            style={[
              styles.key,
              {
                height: h,
                backgroundColor: bg,
                borderWidth: stroke ? OUTLINE : 0,
                transform: [{ translateY: pressed ? DEPTH : 0 }],
              },
            ]}
          >
            {icon ? icon : <Text style={[styles.keyText, { color }]}>{label}</Text>}
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: GAP,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  numbersCol: { flex: 3, gap: GAP },
  actionsCol: { flex: 1, gap: GAP },
  row: { flexDirection: 'row', gap: GAP },
  key: {
    borderRadius: 18,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontFamily: fonts.extra, fontSize: 30, lineHeight: 38, ...centerText(30, 38) },
});
