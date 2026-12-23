import { Platform, TextStyle } from 'react-native';

const FONT_REGULAR = 'Baloo2_400Regular';
const FONT_MEDIUM = 'Baloo2_500Medium';
const FONT_SEMIBOLD = 'Baloo2_600SemiBold';
const FONT_BOLD = 'Baloo2_700Bold';
const FONT_EXTRA = 'Baloo2_800ExtraBold';

export const fonts = {
  regular: FONT_REGULAR,
  medium: FONT_MEDIUM,
  semibold: FONT_SEMIBOLD,
  bold: FONT_BOLD,
  extra: FONT_EXTRA,
};

/** Baloo 2 có khoảng trống trên dòng lớn: lineHeight ≈ 1.25 × cỡ chữ cho gọn. */
export const typography = {
  display: { fontSize: 48, lineHeight: 58, fontFamily: FONT_EXTRA },
  h1: { fontSize: 32, lineHeight: 40, fontFamily: FONT_EXTRA },
  h2: { fontSize: 26, lineHeight: 33, fontFamily: FONT_EXTRA },
  h3: { fontSize: 21, lineHeight: 27, fontFamily: FONT_BOLD },
  body: { fontSize: 17, lineHeight: 23, fontFamily: FONT_SEMIBOLD },
  bodyLg: { fontSize: 20, lineHeight: 27, fontFamily: FONT_SEMIBOLD },
  caption: { fontSize: 15, lineHeight: 20, fontFamily: FONT_BOLD },
  button: { fontSize: 22, lineHeight: 28, fontFamily: FONT_EXTRA },
  question: { fontSize: 28, lineHeight: 38, fontFamily: FONT_BOLD },
} satisfies Record<string, TextStyle>;

/**
 * Baloo 2: ascent 1.078em, descent 0.524em (dòng tự nhiên 1.602em). Khi lineHeight nhỏ hơn mức đó,
 * React Native trên iOS không bù baseline: phần descent giữ ở đáy dòng, phía trên bị cắt bớt, nên
 * chữ và số nằm lệch lên khoảng 0.2em (thấy rõ trong ô đáp án, phím số, nút bấm).
 * Trả về style dịch chữ xuống cho tâm chữ hoa/số (~0.30em trên baseline) về giữa dòng.
 * Chỉ dịch hình vẽ, không đổi kích thước bố cục.
 */
export function centerText(fontSize: number, lineHeight: number): TextStyle {
  if (Platform.OS !== 'ios' || lineHeight >= fontSize * 1.602) return {};
  const dy = fontSize * (0.524 + 0.3) - lineHeight / 2;
  return dy > 0.5 ? { transform: [{ translateY: Math.round(dy * 2) / 2 }] } : {};
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 26,
  pill: 999,
};
