import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/state/hooks/use-settings';
import { useThemeColors } from '@/theme/use-theme-colors';

// The bars (ticker, collapsed header, tab bar, detail top bar, peek backdrop, toast).
//
// `solid` → an OPAQUE bar (no blur, solid background): scrolling content never bleeds
// through. Used for the chrome bars where translucency looks muddy (especially with
// Android's weak blur). Without `solid` it's a real frosted BlurView + semi-opaque
// `bar` fill, for the overlay glass (peek backdrop, toast). `blur` is the prototype's
// px radius mapped to expo-blur's 0–100 scale.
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
        // iOS blurs natively. On Android the real blur (`dimezisBlurView`) now requires a
        // `blurTarget` ref to a <BlurTargetView> wrapping the content; without it expo-blur
        // already falls back to 'none'. We lean on the semi-opaque `bar` fill below on
        // Android (its blur is weak/muddy anyway), so we keep blurMethod at its 'none' default.
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bar }]} pointerEvents="none" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { overflow: 'hidden' } });
