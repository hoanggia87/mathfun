import React, { useImperativeHandle, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors, fonts } from '@/theme';

export type WheelSegmentData = { points: number; color: string };

type Props = {
  segments: WheelSegmentData[];
  size: number;
  onResult: (idx: number, points: number) => void;
};

export type WheelHandle = {
  spin: () => void;
};

/** Màu mặc định của bản cũ → màu ấm mới, để vòng quay đã lưu vẫn hợp giao diện. */
const LEGACY_COLORS: Record<string, string> = {
  '#FF6B9D': colors.coral,
  '#5BC0EB': '#3E7CB1',
  '#52B788': colors.green,
  '#FF8A00': colors.orange,
  '#9B5DE5': '#8E5BB5',
  '#FFC107': colors.gold,
  '#E63946': colors.coralDark,
  '#06AED5': colors.titleGreen,
};

export function wheelColor(c: string): string {
  return LEGACY_COLORS[c.toUpperCase()] ?? c;
}

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polar(cx, cy, r, endDeg);
  const end = polar(cx, cy, r, startDeg);
  const large = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y} Z`;
}

const RIM = 10;

export const LuckyWheel = React.forwardRef<WheelHandle, Props>(({ segments, size, onResult }, ref) => {
  const rotation = useSharedValue(0);
  const r = size / 2;
  const inner = r - RIM;
  const segAngle = 360 / segments.length;

  const slices = useMemo(() => {
    return segments.map((s, i) => {
      const start = i * segAngle;
      const end = start + segAngle;
      const labelAngle = start + segAngle / 2;
      const labelPos = polar(r, r, inner * 0.66, labelAngle);
      return {
        path: arcPath(r, r, inner, start, end),
        color: wheelColor(s.color),
        points: s.points,
        labelX: labelPos.x,
        labelY: labelPos.y,
      };
    });
  }, [segments, r, inner, segAngle]);

  const studs = useMemo(
    () => Array.from({ length: 16 }, (_, i) => polar(r, r, r - RIM / 2 - 1, (i * 360) / 16)),
    [r]
  );

  useImperativeHandle(ref, () => ({
    spin: () => {
      cancelAnimation(rotation);
      const targetIdx = Math.floor(Math.random() * segments.length);
      const fullSpins = 5 + Math.floor(Math.random() * 3);
      const stopAt = 360 - (targetIdx * segAngle + segAngle / 2);
      const target = fullSpins * 360 + stopAt;
      const current = rotation.value % 360;
      rotation.value = current;
      rotation.value = withTiming(
        current + (target - current),
        { duration: 4500, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) {
            runOnJS(onResult)(targetIdx, segments[targetIdx].points);
          }
        }
      );
    },
  }));

  const wheelStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const pointerW = 40;
  const pointerH = 46;

  return (
    <View style={[styles.wrap, { width: size + 24, height: size + 36 }]}>
      <View style={{ marginTop: 18 }}>
        {/* gờ dưới giống nút */}
        <View
          style={{
            position: 'absolute',
            top: 6,
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.ink,
          }}
        />
        <Animated.View style={[{ width: size, height: size }, wheelStyle]}>
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Circle cx={r} cy={r} r={r - 1.5} fill={colors.cream} stroke={colors.ink} strokeWidth={3} />
            <G>
              {slices.map((s, i) => (
                <Path key={i} d={s.path} fill={s.color} stroke={colors.ink} strokeWidth={2.5} />
              ))}
              {slices.map((s, i) => (
                <SvgText
                  key={`t-${i}`}
                  x={s.labelX}
                  y={s.labelY}
                  fontSize={size * 0.085}
                  fontFamily={fonts.extra}
                  fill="#fff"
                  stroke={colors.ink}
                  strokeWidth={1}
                  textAnchor="middle"
                  alignmentBaseline="middle"
                  rotation={i * segAngle + segAngle / 2}
                  originX={s.labelX}
                  originY={s.labelY}
                >
                  {s.points}
                </SvgText>
              ))}
            </G>
            {studs.map((p, i) => (
              <Circle key={`s-${i}`} cx={p.x} cy={p.y} r={2.6} fill={i % 2 ? colors.gold : '#fff'} />
            ))}
          </Svg>
        </Animated.View>
        <View style={[styles.hub, { left: r - 22, top: r - 22 }]} />
      </View>

      <Svg
        width={pointerW}
        height={pointerH}
        style={{ position: 'absolute', top: 0, left: (size + 24) / 2 - pointerW / 2 }}
      >
        <Path
          d={`M 4 4 L ${pointerW - 4} 4 L ${pointerW / 2} ${pointerH - 4} Z`}
          fill={colors.coral}
          stroke={colors.ink}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
});

LuckyWheel.displayName = 'LuckyWheel';

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  hub: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.cream,
    borderWidth: 3,
    borderColor: colors.ink,
  },
});
