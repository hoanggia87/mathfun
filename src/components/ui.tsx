import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';

import { feedbackTap } from '@/lib/audio';
import { centerText, colors, fonts, OUTLINE, radius, spacing } from '@/theme';

/** Chiều rộng tối đa của nội dung (iPad vẫn gọn như trên điện thoại). */
export const CONTENT_MAX_WIDTH = 620;

// MARK: - Nền

/** Nền cam vàng với hai vầng tròn sáng và một cung nét đứt. */
export function PlayfulBackground() {
  const { width: w, height: h } = useWindowDimensions();
  const r = w * 0.55;
  const cx = w * 0.05;
  const cy = h * 0.2;
  const a0 = (198 * Math.PI) / 180;
  const a1 = (342 * Math.PI) / 180;
  const arc = `M ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={w} height={h}>
        <Circle cx={w} cy={h * 0.12} r={w * 0.45} fill={colors.sunLight} />
        <Circle cx={w * 0.02} cy={h * 0.98} r={w * 0.4} fill={colors.sunLight} fillOpacity={0.7} />
        <Path
          d={arc}
          stroke="#FFFFFF"
          strokeOpacity={0.6}
          strokeWidth={2.5}
          strokeDasharray="8 9"
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

// MARK: - Khung màn hình

type ScreenProps = {
  title?: string;
  /** Hiện nút quay lại (mặc định: có khi có tiêu đề). */
  back?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  children: React.ReactNode;
  /** Nội dung cuộn được (mặc định: có). */
  scroll?: boolean;
  footer?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  edges?: Edge[];
  /** Căn giữa nội dung theo chiều dọc khi màn hình còn trống (iPad). */
  center?: boolean;
};

/** Nền + vùng an toàn + thanh tiêu đề (nút tròn quay lại, tiêu đề giữa) + nội dung giới hạn chiều rộng. */
export function Screen({
  title,
  back,
  onBack,
  right,
  children,
  scroll = true,
  footer,
  contentStyle,
  edges = ['top', 'bottom'],
  center,
}: ScreenProps) {
  const nav = useNavigation();
  const showBack = back ?? !!title;
  const handleBack = () => {
    feedbackTap();
    if (onBack) onBack();
    else if (nav.canGoBack()) nav.goBack();
  };

  const header =
    title !== undefined || showBack || right ? (
      <View style={styles.header}>
        <View style={styles.headerSide}>
          {showBack && <CircleButton icon="chevron-back" onPress={handleBack} label="Quay lại" />}
        </View>
        <Text style={[styles.headerTitle, centerText(21, 27)]} numberOfLines={1}>
          {title}
        </Text>
        <View style={[styles.headerSide, { alignItems: 'flex-end' }]}>{right}</View>
      </View>
    ) : null;

  const inner = (
    <View style={[styles.content, center && { justifyContent: 'center', paddingBottom: 40 }, contentStyle]}>
      {children}
    </View>
  );

  return (
    <View style={styles.root}>
      <PlayfulBackground />
      <SafeAreaView style={styles.safe} edges={edges}>
        {header}
        {scroll ? (
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {inner}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>{inner}</View>
        )}
        {footer ? (
          <View style={styles.footer}>
            <View style={styles.footerInner}>{footer}</View>
          </View>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

/** Nút tròn nền kem viền mực, dùng cho quay lại / đóng / sửa / xoá. */
export function CircleButton({
  icon,
  onPress,
  label,
  size = 44,
  color = colors.cream,
  iconColor = colors.ink,
  disabled,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  label: string;
  size?: number;
  color?: string;
  iconColor?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.circleBtn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
      ]}
    >
      <Ionicons name={icon} size={size * 0.52} color={iconColor} />
    </Pressable>
  );
}

// MARK: - Nút có gờ

/** Bù baseline cho tiêu đề nút, theo cỡ chữ/lineHeight thật sau khi gộp textStyle. */
function titleCenter(titleSize: number, textStyle?: StyleProp<TextStyle>): TextStyle {
  const t = StyleSheet.flatten(textStyle) ?? {};
  const fs = t.fontSize ?? titleSize;
  return centerText(fs, t.lineHeight ?? (t.fontSize ? fs * 1.28 : titleSize * 1.28));
}

export type ChunkyVariant = 'primary' | 'accent' | 'plain' | 'dark' | 'danger' | 'option' | 'optionOn';

const VARIANTS: Record<
  ChunkyVariant,
  { color: string; text: string; edge: string; stroke?: string }
> = {
  primary: { color: colors.green, text: colors.white, edge: colors.greenDark },
  accent: { color: colors.orange, text: colors.white, edge: colors.orangeDark },
  plain: { color: colors.cream, text: colors.ink, edge: colors.ink, stroke: colors.ink },
  dark: { color: colors.ink, text: colors.white, edge: '#000000' },
  danger: { color: colors.coral, text: colors.white, edge: colors.coralDark },
  option: { color: colors.white, text: colors.ink, edge: 'rgba(38,43,40,0.18)', stroke: 'rgba(38,43,40,0.22)' },
  optionOn: { color: colors.green, text: colors.white, edge: colors.greenDark },
};

type ChunkyProps = {
  onPress: () => void;
  variant?: ChunkyVariant;
  title?: string;
  subtitle?: string;
  /** Nội dung tuỳ ý thay cho title/subtitle. */
  children?: React.ReactNode;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  size?: 'sm' | 'md' | 'lg';
  align?: 'center' | 'left';
  disabled?: boolean;
  capsule?: boolean;
  depth?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  /** Không phát tiếng "tách" khi bấm (khi nơi gọi tự phát âm thanh khác). */
  silent?: boolean;
};

/** Nút phẳng có gờ dưới, lún xuống khi bấm. */
export function ChunkyButton({
  onPress,
  variant = 'primary',
  title,
  subtitle,
  children,
  icon,
  size = 'md',
  align = 'center',
  disabled,
  capsule,
  depth,
  style,
  textStyle,
  accessibilityLabel,
  silent,
}: ChunkyProps) {
  const v = VARIANTS[variant];
  const d = depth ?? (size === 'sm' ? 3 : 5);
  const r = capsule ? 999 : size === 'sm' ? 14 : 22;
  const pad =
    size === 'sm'
      ? { paddingVertical: 7, paddingHorizontal: 14, minHeight: 40 }
      : size === 'lg'
      ? { paddingVertical: 16, paddingHorizontal: 22, minHeight: 64 }
      : { paddingVertical: 12, paddingHorizontal: 18, minHeight: 54 };
  const titleSize = size === 'sm' ? 16 : size === 'lg' ? (subtitle ? 27 : 24) : 20;

  return (
    <Pressable
      onPress={() => {
        if (!silent) feedbackTap();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, subtitle].filter(Boolean).join('. ')}
      accessibilityState={{ disabled: !!disabled }}
      style={[{ paddingBottom: d, opacity: disabled ? 0.45 : 1 }, style]}
    >
      {({ pressed }) => (
        <>
          <View
            style={[
              StyleSheet.absoluteFillObject,
              { top: d, borderRadius: r, backgroundColor: v.edge },
            ]}
          />
          <View
            style={[
              {
                borderRadius: r,
                backgroundColor: v.color,
                borderWidth: v.stroke ? (variant === 'option' ? 2 : OUTLINE) : 0,
                borderColor: v.stroke,
                justifyContent: 'center',
                alignItems: align === 'left' ? 'stretch' : 'center',
                transform: [{ translateY: pressed ? d : 0 }],
              },
              pad,
            ]}
          >
            {children ?? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: align === 'left' ? 'flex-start' : 'center',
                  gap: 10,
                }}
              >
                {icon ? <Ionicons name={icon} size={titleSize + 4} color={v.text} /> : null}
                <View style={{ flexShrink: 1, alignItems: align === 'left' ? 'flex-start' : 'center' }}>
                  {title ? (
                    <Text
                      style={[
                        { fontFamily: fonts.extra, fontSize: titleSize, lineHeight: titleSize * 1.28, color: v.text },
                        textStyle,
                        titleCenter(titleSize, textStyle),
                      ]}
                      numberOfLines={2}
                    >
                      {title}
                    </Text>
                  ) : null}
                  {subtitle ? (
                    <Text
                      style={{
                        fontFamily: fonts.semibold,
                        fontSize: 15,
                        lineHeight: 19,
                        color: v.text,
                        opacity: 0.88,
                        ...centerText(15, 19),
                      }}
                      numberOfLines={2}
                    >
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
              </View>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
}

// MARK: - Thẻ & chữ

/** Thẻ màu kem viền mực đậm. */
export function Panel({
  children,
  style,
  padding = spacing.md,
  fill = colors.cream,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  fill?: string;
}) {
  return <View style={[styles.panel, { padding, backgroundColor: fill }, style]}>{children}</View>;
}

export function PanelTitle({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.panelTitle, style]}>{children}</Text>;
}

const OUTLINE_OFFSETS = [
  [-2.5, 0], [2.5, 0], [0, -2.5], [0, 2.5],
  [-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8],
];

/** Chữ tiêu đề xanh đậm viền trắng. */
export function TitleText({
  text,
  size = 40,
  color = colors.titleGreen,
  style,
}: {
  text: string;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const ts: TextStyle = {
    fontFamily: fonts.extra,
    fontSize: size,
    lineHeight: size * 1.22,
    textAlign: 'center',
  };
  return (
    <View style={[{ alignSelf: 'center' }, style]} accessible accessibilityRole="header" accessibilityLabel={text}>
      {OUTLINE_OFFSETS.map(([x, y], i) => (
        <Text
          key={i}
          importantForAccessibility="no"
          style={[ts, { position: 'absolute', left: x, right: -x, top: y, bottom: -y, color: '#FFFFFF' }]}
        >
          {text}
        </Text>
      ))}
      <Text style={[ts, { color }]}>{text}</Text>
    </View>
  );
}

const PILL_CENTER = centerText(15, 20);

/** Nhãn nhỏ dạng viên: "Đúng 3". */
export function Pill({
  text,
  color = colors.cream,
  textColor = colors.ink,
  style,
}: {
  text: string;
  color?: string;
  textColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.pill, { backgroundColor: color }, style]}>
      <Text style={[styles.pillText, PILL_CENTER, { color: textColor }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

export function ProgressBar({
  value,
  color = colors.green,
  height = 10,
  style,
}: {
  value: number;
  color?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const pct = Math.min(Math.max(value, 0), 1);
  return (
    <View style={[{ height, borderRadius: height / 2, backgroundColor: colors.creamDark, overflow: 'hidden' }, style]}>
      <View
        style={{
          width: `${pct * 100}%`,
          minWidth: height,
          height,
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

/** Ba ngôi sao tĩnh (nhỏ) cho danh sách. */
export function StarsRow({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessible accessibilityLabel={`${count} trên 3 sao`}>
      {[0, 1, 2].map((i) => (
        <Ionicons key={i} name="star" size={size} color={i < count ? colors.gold : colors.inkFaint} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.sun },
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    minHeight: 56,
  },
  headerSide: { minWidth: 96, flexDirection: 'row' },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.extra,
    fontSize: 21,
    lineHeight: 27,
    color: colors.ink,
  },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.md + 4, paddingBottom: spacing.lg },
  content: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', gap: spacing.md, flexGrow: 1 },
  footer: {
    backgroundColor: 'rgba(249,180,66,0.97)',
    paddingHorizontal: spacing.md + 4,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  footerInner: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', gap: spacing.xs },
  circleBtn: {
    borderWidth: OUTLINE,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    borderRadius: radius.xl,
    borderWidth: OUTLINE,
    borderColor: colors.ink,
  },
  panelTitle: {
    fontFamily: fonts.extra,
    fontSize: 19,
    lineHeight: 25,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  pillText: { fontFamily: fonts.extra, fontSize: 15, lineHeight: 20, fontVariant: ['tabular-nums'] },
});
