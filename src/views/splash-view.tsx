import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { EASE_BEZIER, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Branded splash (~2s): a gold-rimmed diamond mark with a gradient core springs in,
// the wordmark fades up, then the whole thing fades out and calls onDone.
export function SplashView({ onDone }: { onDone: () => void }) {
  const colors = useThemeColors();
  const enter = useSharedValue(0);
  const out = useSharedValue(0);

  useEffect(() => {
    enter.set(withTiming(1, { duration: 620, easing: Easing.bezier(...EASE_BEZIER) }));
    out.set(withDelay(1500, withTiming(1, { duration: 480, easing: Easing.in(Easing.ease) })));
    const t = setTimeout(onDone, 2050);
    return () => clearTimeout(t);
  }, [enter, out, onDone]);

  const container = useAnimatedStyle(() => ({ opacity: 1 - out.get() }));
  const mark = useAnimatedStyle(() => ({ opacity: enter.get(), transform: [{ scale: 0.8 + enter.get() * 0.2 }] }));
  const word = useAnimatedStyle(() => ({ opacity: enter.get(), transform: [{ translateY: (1 - enter.get()) * 8 }] }));

  return (
    <Animated.View
      style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }, container]}
    >
      <Animated.View style={mark}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            borderWidth: 1.5,
            borderColor: colors.primary,
            transform: [{ rotate: '45deg' }],
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <LinearGradient
            colors={[colors.goldLight, colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 30, height: 30, borderRadius: 9 }}
          />
        </View>
      </Animated.View>

      <Animated.View style={[{ marginTop: 28 }, word]}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 28, color: colors.onSurface, letterSpacing: -0.4 }}>
          MyWatchlist<Text style={{ color: colors.primary }}>.</Text>
        </Text>
      </Animated.View>
    </Animated.View>
  );
}
