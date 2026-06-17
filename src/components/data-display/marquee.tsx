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

// Infinite horizontal scroll for the ticker bar (replaces the CSS `marquee` 38s loop). Children are
// rendered TWICE for a seamless wrap: when the first copy has fully scrolled out (translateX =
// -width), the second copy sits exactly where the first started.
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
      {/* No renderToHardwareTextureAndroid: it rasterizes this View + children into ONE GPU texture,
          but the doubled strip (~18 items ≈ 5000px) overflows GL_MAX_TEXTURE_SIZE (4096px on many
          devices) — the overflow goes undrawn and scrolls through as a blank gap. A translate-only
          animation re-composites the static display list anyway, so the texture bought nothing. */}
      <Animated.View style={[{ flexDirection: 'row' }, anim]}>
        <View style={{ flexDirection: 'row' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          {children}
        </View>
        <View style={{ flexDirection: 'row' }}>{children}</View>
      </Animated.View>
    </View>
  );
}
