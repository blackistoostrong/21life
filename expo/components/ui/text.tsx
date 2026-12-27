import { colors } from '@/constants/theme';
import { forwardRef } from 'react';
import { Text as NativeText, StyleSheet, type TextProps } from 'react-native';

/** Explicit local font faces keep the same weight on Android and iOS. */
export const Text = forwardRef<NativeText, TextProps>(function Text({ style, ...props }, ref) {
  const flattened = StyleSheet.flatten(style);
  const weight = flattened?.fontWeight;
  const numeric = weight === 'bold' ? 700 : Number(weight) || 400;
  const fontFamily = numeric >= 700 ? 'Inter_700Bold' : numeric >= 600 ? 'Inter_600SemiBold' : numeric >= 500 ? 'Inter_500Medium' : 'Inter_400Regular';
  return <NativeText ref={ref} {...props} style={[{ fontFamily, color: colors.foreground }, style, !flattened?.fontFamily && { fontWeight: 'normal', fontFamily }]} />;
});
