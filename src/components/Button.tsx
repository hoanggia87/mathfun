import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { ChunkyButton, type ChunkyVariant } from './ui';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

const MAP: Record<Variant, ChunkyVariant> = {
  primary: 'primary',
  secondary: 'accent',
  ghost: 'plain',
  danger: 'danger',
};

/** Nút có gờ (giữ API cũ để các màn dùng chung). */
export function Button({ title, onPress, variant = 'primary', size = 'md', disabled, fullWidth, style }: Props) {
  return (
    <ChunkyButton
      title={title}
      onPress={onPress}
      variant={MAP[variant]}
      size={size}
      disabled={disabled}
      style={[fullWidth ? { alignSelf: 'stretch' } : { alignSelf: 'center' }, style]}
    />
  );
}
