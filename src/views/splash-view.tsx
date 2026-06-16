import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Platform, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { EASE_BEZIER, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Branded splash (~2s): a gold-rimmed diamond outline + a smaller glowing gradient core
// spring in, the wordmark fades up, then the whole thing fades out and calls onDone.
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
      style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, backgroundColor: colors.background }, container]}
    >
      {/* mark: a 48px gold diamond outline with a 21px glowing gradient core */}
      <Animated.View style={mark}>
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 13,
            borderWidth: 1.5,
            borderColor: colors.primary,
            transform: [{ rotate: '45deg' }],
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <LinearGradient
            colors={['#ecd49a', colors.primary]}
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
        </View>
      </Animated.View>

      <Animated.View style={word}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 26, color: colors.onSurface, letterSpacing: -0.26 }}>
          MyWatchlist<Text style={{ color: colors.primary }}>.</Text>
        </Text>
      </Animated.View>
    </Animated.View>
  );
}
