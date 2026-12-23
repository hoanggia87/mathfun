import React from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { centerText, colors, fonts, OUTLINE } from '@/theme';
import { PHOTO_AVATAR } from '@/lib/sync/snapshot';

type Props = {
  uri: string | null;
  name: string;
  size?: number;
  style?: ViewStyle;
};

export const DEFAULT_AVATARS = ['🦁', '🐯', '🐻', '🐼', '🐨', '🦊', '🐶', '🐱', '🐰', '🐸', '🦄', '🐵'];

const AVATAR_BG = [colors.greenSoft, colors.orangeSoft, colors.coralSoft, '#FFF1C9', '#DDE9F5'];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h;
}

/** Ảnh đại diện tròn viền mực: ảnh thật, emoji hoặc chữ cái đầu. */
export function Avatar({ uri: rawUri, name, size = 80, style }: Props) {
  // Ảnh chọn trên máy khác (đồng bộ iCloud chỉ báo "có ảnh"): hiện chữ cái đầu.
  const uri = rawUri === PHOTO_AVATAR ? null : rawUri;
  const isEmoji = !!uri && /^\p{Emoji}/u.test(uri);
  const frame = { width: size, height: size, borderRadius: size / 2 };

  if (uri && !isEmoji) {
    return (
      <View style={[styles.wrap, frame, style]}>
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
      </View>
    );
  }

  const h = hashName(name || '?');
  const display = isEmoji ? uri : name?.trim()?.charAt(0).toUpperCase() || '?';
  return (
    <View style={[styles.wrap, styles.fallback, frame, { backgroundColor: AVATAR_BG[h % AVATAR_BG.length] }, style]}>
      <Text
        style={
          isEmoji
            ? { fontSize: size * 0.56, lineHeight: size * 0.72 }
            : { fontSize: size * 0.48, lineHeight: size * 0.62, fontFamily: fonts.extra, color: colors.titleGreen, ...centerText(size * 0.48, size * 0.62) }
        }
      >
        {display}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    borderWidth: OUTLINE,
    borderColor: colors.ink,
    backgroundColor: colors.cream,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
