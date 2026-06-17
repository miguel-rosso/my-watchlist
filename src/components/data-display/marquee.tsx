import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

// Infinite horizontal scroll for the ticker bar (replaces the CSS `marquee` 38s loop).
// The children are rendered TWICE so the wrap is seamless: when the first copy has
// fully scrolled out (translateX = -width), the second copy sits exactly where the
// first started.
export function Marquee({ durationMs = 38000, children }: { durationMs?: number; children: ReactNode }) {
  const [w, setW] = useState(0); // width of ONE copy
  const x = useSharedValue(0);

  useEffect(() => {
    if (!w) return;
    x.set(0);
    x.set(withRepeat(withTiming(-w, { duration: durationMs, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(x);
  }, [w, durationMs, x]);

  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View style={{ overflow: 'hidden' }}>
      {/* renderToHardwareTextureAndroid: rasterize the (doubled) text strip once so the
          continuous translateX only moves a cached layer instead of re-compositing all
          the Text every frame. */}
      <Animated.View style={[{ flexDirection: 'row' }, anim]} renderToHardwareTextureAndroid>
        <View style={{ flexDirection: 'row' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          {children}
        </View>
        <View style={{ flexDirection: 'row' }}>{children}</View>
      </Animated.View>
    </View>
  );
}
