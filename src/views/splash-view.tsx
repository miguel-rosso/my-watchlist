import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Platform, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { BRAND_GOLD } from '@/theme/brand';
import { EASE_BEZIER, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Branded splash (~2s), ported 1:1 from the prototype's @keyframes:
//   splashRing  1.3s       rotate(-70deg) scale(.3) → rotate(45deg) scale(1)  (diamond spins in)
//   splashCore  1.2s .25s  scale(0) → 1.3 (overshoot) → 1                     (glowing core pops)
//   splashWord  .7s .55s   translateY(10) → 0                                 (wordmark rises)
//   splashOut   2s         opacity 1 until 80% (1.6s) then → 0                (whole thing fades)
// The first frame is just the background (everything starts at opacity 0); the native splash is a
// blank background too (see app.config.ts), so the OS splash hands off here with no visible jump.
const EASE = Easing.bezier(...EASE_BEZIER);

export function SplashView({ onDone }: { onDone: () => void }) {
  const colors = useThemeColors();
  const ring = useSharedValue(0); // 0 → 1 over 1.3s
  const coreScale = useSharedValue(0); // 0 → 1.3 → 1
  const coreOpacity = useSharedValue(0);
  const word = useSharedValue(0); // 0 → 1
  const out = useSharedValue(0); // 0 → 1 (fade-out progress)

  useEffect(() => {
    ring.set(withTiming(1, { duration: 1300, easing: EASE }));
    // 0 → 1.3 over the first 60% (720ms), then settle 1.3 → 1 over the rest (480ms).
    coreScale.set(withDelay(250, withSequence(withTiming(1.3, { duration: 720, easing: EASE }), withTiming(1, { duration: 480, easing: EASE }))));
    coreOpacity.set(withDelay(250, withTiming(1, { duration: 480, easing: EASE })));
    word.set(withDelay(550, withTiming(1, { duration: 700, easing: Easing.out(Easing.ease) })));
    // Hold opaque until 80% of the 2s, then fade over the final 400ms.
    out.set(withDelay(1600, withTiming(1, { duration: 400, easing: Easing.in(Easing.ease) })));
    const t = setTimeout(onDone, 2050);
    return () => clearTimeout(t);
  }, [ring, coreScale, coreOpacity, word, out, onDone]);

  const container = useAnimatedStyle(() => ({ opacity: 1 - out.get() }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.get(),
    transform: [{ rotate: `${-70 + ring.get() * 115}deg` }, { scale: 0.3 + ring.get() * 0.7 }],
  }));
  const coreStyle = useAnimatedStyle(() => ({
    opacity: coreOpacity.get(),
    transform: [{ rotate: '45deg' }, { scale: coreScale.get() }],
  }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: word.get(), transform: [{ translateY: (1 - word.get()) * 10 }] }));

  return (
    <Animated.View
      style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, backgroundColor: colors.background }, container]}
    >
      {/* mark: a 48px gold diamond outline (spins in) + a 21px glowing gradient core (pops) */}
      <View style={{ width: 90, height: 90, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={[
            {
              position: 'absolute',
              width: 48,
              height: 48,
              borderRadius: 13,
              borderWidth: 1.5,
              borderColor: colors.primary,
            },
            ringStyle,
          ]}
        />
        <Animated.View style={[{ position: 'absolute' }, coreStyle]}>
          <LinearGradient
            colors={[BRAND_GOLD, colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 21,
              height: 21,
              borderRadius: 6,
              ...Platform.select({
                ios: { shadowColor: colors.primary, shadowOpacity: 0.55, shadowRadius: 13, shadowOffset: { width: 0, height: 0 } },
                android: { elevation: 6 },
              }),
            }}
          />
        </Animated.View>
      </View>

      <Animated.View style={wordStyle}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 26, color: colors.onSurface, letterSpacing: -0.26 }}>
          MyWatchlist<Text style={{ color: colors.primary }}>.</Text>
        </Text>
      </Animated.View>
    </Animated.View>
  );
}
