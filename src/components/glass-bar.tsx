import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/state/hooks/use-settings';
import { useThemeColors } from '@/theme/use-theme-colors';

// The frosted bars (ticker, collapsed header, tab bar, peek backdrop, toast). RN has
// no `backdrop-filter`, so we layer a real BlurView + a semi-opaque `bar` fill on top
// of it: even when Android blur is weak, the fill guarantees the right tint and
// legibility. `blur` is the prototype's px radius, mapped to expo-blur's 0–100 scale.
type Props = {
  blur?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function GlassBar({ blur = 18, className, style, children }: Props) {
  const colors = useThemeColors();
  const theme = useTheme();
  const intensity = Math.min(100, Math.round(blur * 3));

  return (
    <View className={className} style={[styles.wrap, style]}>
      <BlurView
        intensity={intensity}
        tint={theme === 'dark' ? 'dark' : 'light'}
        // Android needs the experimental method for a real blur; iOS blurs natively.
        experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bar }]} pointerEvents="none" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { overflow: 'hidden' } });
