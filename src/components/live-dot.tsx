import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useThemeColors } from '@/theme/use-theme-colors';

// The connection dot on the summary card: green and slow when live, amber and faster
// when reconnecting.
export function LiveDot({ live, size = 7 }: { live: boolean; size?: number }) {
  const colors = useThemeColors();
  const o = useSharedValue(1);
  useEffect(() => {
    // Prototype: live pulses slowly (~2.1s); reconnecting blinks faster.
    o.set(withRepeat(withTiming(0.28, { duration: live ? 1050 : 300 }), -1, true));
  }, [live, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return (
    <Animated.View
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: live ? colors.success : colors.warning }, style]}
    />
  );
}
