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

// Scroll speed in px/s. At the typical ticker width (~1520px) this reproduces the original feel
// (38s loop → 1520/38 ≈ 40 px/s). Duration is derived per-width so velocity stays constant even
// when live-price updates cause the content width to change between poll cycles.
export const MARQUEE_SPEED_PX_PER_SEC = 40;

// Pure helper: derive animation duration from content width at a constant scroll speed.
// Exported for unit testing — no side effects, no RN deps.
export function marqueeDuration(width: number, speedPxPerSec: number): number {
  return (width / speedPxPerSec) * 1000;
}

// Infinite horizontal scroll for the ticker bar. Children are rendered TWICE for a seamless wrap:
// when the first copy has fully scrolled out (translateX = -width), the second copy sits exactly
// where the first started.
export function Marquee({ speed = MARQUEE_SPEED_PX_PER_SEC, children }: { speed?: number; children: ReactNode }) {
  const [w, setW] = useState(0); // width of ONE copy (integer px)
  const x = useSharedValue(0);

  useEffect(() => {
    if (!w) return;
    const duration = marqueeDuration(w, speed);
    x.set(0);
    x.set(withRepeat(withTiming(-w, { duration, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(x);
  }, [w, speed, x]);

  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View style={{ overflow: 'hidden' }}>
      {/* No renderToHardwareTextureAndroid: it rasterizes this View + children into ONE GPU texture,
          but the doubled strip (~18 items ≈ 5000px) overflows GL_MAX_TEXTURE_SIZE (4096px on many
          devices) — the overflow goes undrawn and scrolls through as a blank gap. A translate-only
          animation re-composites the static display list anyway, so the texture bought nothing. */}
      <Animated.View style={[{ flexDirection: 'row' }, anim]}>
        <View
          style={{ flexDirection: 'row' }}
          onLayout={(e) => {
            // Round to integer to absorb sub-pixel reflow; bail if unchanged so the animation
            // effect doesn't restart on incidental jitter between live-price poll cycles.
            const next = Math.round(e.nativeEvent.layout.width);
            if (next !== w) setW(next);
          }}
        >
          {children}
        </View>
        <View style={{ flexDirection: 'row' }}>{children}</View>
      </Animated.View>
    </View>
  );
}
