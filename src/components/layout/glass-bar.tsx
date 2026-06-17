import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/state/hooks/use-settings';
import { useThemeColors } from '@/theme/use-theme-colors';

// Chrome bars (ticker, collapsed header, tab bar, detail top bar, peek backdrop, toast).
// `solid` → OPAQUE bar (no blur): scrolling content never bleeds through; used where translucency looks muddy
// (Android's weak blur). Without `solid` it's a frosted BlurView + semi-opaque `bar` fill for overlay glass
// (peek backdrop, toast). `blur` is the prototype's px radius mapped to expo-blur's 0–100 scale.
type Props = {
  blur?: number;
  solid?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function GlassBar({ blur = 18, solid = false, className, style, children }: Props) {
  const colors = useThemeColors();
  const theme = useTheme();

  if (solid) {
    return (
      <View className={className} style={[styles.wrap, { backgroundColor: colors.background }, style]}>
        {children}
      </View>
    );
  }

  const intensity = Math.min(100, Math.round(blur * 3));
  return (
    <View className={className} style={[styles.wrap, style]}>
      <BlurView
        intensity={intensity}
        tint={theme === 'dark' ? 'dark' : 'light'}
        // iOS blurs natively. Android's real blur (`dimezisBlurView`) now needs a `blurTarget` ref to a
        // <BlurTargetView>; without it expo-blur falls back to 'none'. We lean on the semi-opaque `bar` fill
        // below on Android (its blur is weak/muddy anyway) and keep blurMethod at its 'none' default.
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bar }]} pointerEvents="none" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { overflow: 'hidden' } });
