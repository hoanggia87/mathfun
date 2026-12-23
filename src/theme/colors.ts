/**
 * Bảng màu phẳng, ấm (cùng phong cách Cửu Chương Vui):
 * nền cam vàng, thẻ kem viền mực đậm, xanh lá là màu chính, cam là màu phụ.
 */
const palette = {
  sun: '#F9B442',
  sunLight: '#FCC86A',
  cream: '#FFF8EC',
  creamDark: '#F1E6D1',
  ink: '#262B28',
  inkSoft: 'rgba(38,43,40,0.6)',
  inkFaint: 'rgba(38,43,40,0.12)',
  green: '#2F8F68',
  greenDark: '#226F50',
  greenSoft: '#DCEFE4',
  orange: '#F39C2C',
  orangeDark: '#C97A16',
  orangeSoft: '#FCE3BD',
  ochre: '#C08A2B',
  coral: '#E4573D',
  coralDark: '#B8432E',
  coralSoft: '#FADCD4',
  gold: '#F2A21B',
  titleGreen: '#2B6E4E',
  white: '#FFFFFF',
};

export const colors = {
  ...palette,

  // Tên theo vai trò
  bg: palette.sun,
  surface: palette.cream,
  surfaceAlt: palette.creamDark,

  primary: palette.green,
  primaryDark: palette.greenDark,
  accent: palette.orange,
  accentDark: palette.orangeDark,

  success: palette.green,
  successLight: palette.greenSoft,
  danger: palette.coral,
  dangerLight: palette.coralSoft,

  text: palette.ink,
  textMuted: palette.inkSoft,
  textInverse: palette.white,

  border: palette.ink,

  star: palette.gold,
  starOff: palette.inkFaint,

  /** Màu ô vòng quay / avatar: ấm, hợp nền cam vàng. */
  festive: ['#2F8F68', '#F39C2C', '#E4573D', '#2B6E4E', '#F2A21B', '#C08A2B', '#3E7CB1', '#8E5BB5'] as const,
};

/** Độ dày viền mực của thẻ và nút. */
export const OUTLINE = 2.5;
