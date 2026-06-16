import { useEffect, useId } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

// The soft colored "breathing" glows behind the watchlist header (and the detail
// price). RN has neither radial-gradient nor filter:blur on a View, so the glow is an
// SVG RadialGradient; the gentle scale/opacity breathe is Reanimated.

export function GlowBlob({ color, size = 210 }: { color: string; size?: number }) {
  // Unique gradient id per instance (react-native-svg ids can collide across Svgs).
  const id = 'glow' + useId().replace(/:/g, '');
  return (
    <Svg width={size} height={size} pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          {/* Gradual falloff to fake the prototype's filter:blur softness (no hard edge). */}
          <Stop offset="0%" stopColor={color} stopOpacity={0.9} />
          <Stop offset="55%" stopColor={color} stopOpacity={0.32} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width={size} height={size} fill={`url(#${id})`} />
    </Svg>
  );
}

function Breathing({
  children,
  period = 7000,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  period?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(delay, withRepeat(withTiming(1, { duration: period, easing: Easing.inOut(Easing.ease) }), -1, true)));
  }, [period, delay, p]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: 1 + p.get() * 0.18 }], opacity: 0.42 + p.get() * 0.24 }));
  return (
    <Animated.View style={[style, anim]} pointerEvents="none">
      {children}
    </Animated.View>
  );
}

/** Two breathing blobs tinted by sentiment, positioned behind the watchlist header. */
export function HeaderGlow({ color }: { color: string }) {
  return (
    <View style={{ position: 'absolute', top: -40, left: -30, right: -30, height: 300, overflow: 'hidden' }} pointerEvents="none">
      <Breathing period={7000} style={{ position: 'absolute', top: 0, left: '8%' }}>
        <GlowBlob color={color} size={210} />
      </Breathing>
      <Breathing period={9000} delay={1200} style={{ position: 'absolute', top: 24, right: '4%' }}>
        <GlowBlob color={color} size={180} />
      </Breathing>
    </View>
  );
}
