import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useThemeColors } from '@/theme/use-theme-colors';

// Shimmering placeholder shown while markets load (replaces the CSS `skel` keyframe).
export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const colors = useThemeColors();
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withRepeat(withTiming(1, { duration: 1400, easing: Easing.linear }), -1, false));
  }, [p]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(p.get(), [0, 1], [-200, 200]) }] }));
  return (
    <View style={[{ backgroundColor: colors.surfaceContainer, overflow: 'hidden', borderRadius: 6 }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, sweep]}>
        <LinearGradient
          colors={['transparent', 'rgba(255,255,255,0.07)', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}
