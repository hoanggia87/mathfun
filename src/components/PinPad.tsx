import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { centerText, colors, fonts, OUTLINE, spacing } from '@/theme';

/** 4 chấm PIN: rỗng màu kem, đã nhập màu xanh, sai thì viền đỏ cam. */
export function PinDots({ length, error }: { length: number; error?: boolean }) {
  return (
    <View style={styles.dots} accessible accessibilityLabel={`Đã nhập ${length} trên 4 số`}>
      {[0, 1, 2, 3].map((i) => (
        <View
          key={i}
          style={[
            styles.dot,
            length > i && { backgroundColor: error ? colors.coral : colors.green },
            error && { borderColor: colors.coral },
          ]}
        />
      ))}
    </View>
  );
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'back'],
];
const SIZE = 76;
const DEPTH = 4;

/** Bàn phím PIN phím tròn có gờ. */
export function PinPad({ onDigit, onBack }: { onDigit: (d: string) => void; onBack: () => void }) {
  return (
    <View style={styles.pad}>
      {ROWS.map((row, i) => (
        <View key={i} style={styles.padRow}>
          {row.map((d, j) => {
            if (d === '') return <View key={j} style={{ width: SIZE }} />;
            const isBack = d === 'back';
            return (
              <Pressable
                key={j}
                onPress={isBack ? onBack : () => onDigit(d)}
                accessibilityRole="button"
                accessibilityLabel={isBack ? 'Xoá' : d}
                style={{ width: SIZE, height: SIZE + DEPTH }}
              >
                {({ pressed }) => (
                  <>
                    <View style={[styles.keyEdge, isBack && { backgroundColor: colors.orangeDark }]} />
                    <View
                      style={[
                        styles.key,
                        isBack && { backgroundColor: colors.orangeSoft },
                        { transform: [{ translateY: pressed ? DEPTH : 0 }] },
                      ]}
                    >
                      {isBack ? (
                        <Ionicons name="backspace-outline" size={28} color={colors.ink} />
                      ) : (
                        <Text style={styles.keyText}>{d}</Text>
                      )}
                    </View>
                  </>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: spacing.md, justifyContent: 'center' },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: OUTLINE,
    borderColor: colors.ink,
    backgroundColor: colors.cream,
  },
  pad: { gap: 12, alignItems: 'center' },
  padRow: { flexDirection: 'row', gap: 18 },
  keyEdge: {
    position: 'absolute',
    top: DEPTH,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.ink,
  },
  key: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.cream,
    borderWidth: OUTLINE,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontFamily: fonts.extra, fontSize: 30, lineHeight: 38, color: colors.ink, ...centerText(30, 38) },
});
