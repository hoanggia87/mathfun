import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme';

type Props = { stars: 0 | 1 | 2 | 3; size?: number };

/** Ba ngôi sao bật lên lần lượt; sao giữa to hơn. */
export function Stars({ stars, size = 64 }: Props) {
  const s1 = useSharedValue(0);
  const s2 = useSharedValue(0);
  const s3 = useSharedValue(0);

  useEffect(() => {
    s1.value = withDelay(200, withSpring(1, { damping: 8, mass: 1, stiffness: 100 }));
    s2.value = withDelay(500, withSpring(1, { damping: 8, mass: 1, stiffness: 100 }));
    s3.value = withDelay(800, withSpring(1, { damping: 8, mass: 1, stiffness: 100 }));
  }, [stars, s1, s2, s3]);

  const a1 = useAnimatedStyle(() => ({ transform: [{ scale: s1.value }] }));
  const a2 = useAnimatedStyle(() => ({ transform: [{ scale: s2.value }] }));
  const a3 = useAnimatedStyle(() => ({ transform: [{ scale: s3.value }] }));

  const star = (on: boolean, sz: number) => (
    <View style={{ width: sz, height: sz }}>
      <Ionicons name="star" size={sz} color={on ? colors.gold : colors.creamDark} style={StyleSheet.absoluteFill} />
      <Ionicons name="star-outline" size={sz} color={colors.ink} style={StyleSheet.absoluteFill} />
    </View>
  );

  return (
    <View style={styles.row} accessible accessibilityLabel={`${stars} trên 3 sao`}>
      <Animated.View style={[a1, { marginTop: size * 0.3 }]}>{star(stars >= 1, size)}</Animated.View>
      <Animated.View style={a2}>{star(stars >= 2, size * 1.25)}</Animated.View>
      <Animated.View style={[a3, { marginTop: size * 0.3 }]}>{star(stars >= 3, size)}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 10 },
});
