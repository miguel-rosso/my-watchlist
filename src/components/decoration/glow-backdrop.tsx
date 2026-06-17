import { useEffect } from 'react';
import { Image, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

// The soft colored "breathing" glows behind the watchlist header and the detail chart.
// RN has no filter:blur, and an SVG radial gradient reads as a hard circle — so we use a
// real gaussian-blurred glow PNG (white, alpha falloff baked in) and recolor it with
// tintColor. That gives the diffuse, edgeless softness the prototype gets from blur().
const GLOW = require('@/assets/images/glow.png');

export function GlowBlob({
  color,
  size = 210,
  height,
  opacity = 0.5,
}: {
  color: string;
  size?: number;
  height?: number;
  opacity?: number;
}) {
  return (
    <Image source={GLOW} resizeMode="stretch" style={{ width: size, height: height ?? size, opacity, tintColor: color }} />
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
  // Breathe via OPACITY ONLY (no scale). Animating scale on a large tintColor PNG
  // re-samples/re-composites the layer every frame and defeats the hardware-texture
  // cache; opacity-only lets renderToHardwareTextureAndroid rasterize the tinted glow
  // once and only vary alpha per frame. Wider opacity range compensates for the lost
  // scale so the "breathing" still reads.
  const anim = useAnimatedStyle(() => ({ opacity: 0.5 + p.get() * 0.5 }));
  return (
    <Animated.View style={[style, anim]} pointerEvents="none" renderToHardwareTextureAndroid>
      {children}
    </Animated.View>
  );
}

/** Two large, faint breathing glows tinted by sentiment, behind the watchlist header. */
export function HeaderGlow({ color }: { color: string }) {
  return (
    <View style={{ position: 'absolute', top: -60, left: -50, right: -50, height: 340, overflow: 'hidden' }} pointerEvents="none">
      <Breathing period={7000} style={{ position: 'absolute', top: -30, left: '2%' }}>
        <GlowBlob color={color} size={320} opacity={0.16} />
      </Breathing>
      <Breathing period={9000} delay={1200} style={{ position: 'absolute', top: 0, right: '0%' }}>
        <GlowBlob color={color} size={280} opacity={0.12} />
      </Breathing>
    </View>
  );
}
