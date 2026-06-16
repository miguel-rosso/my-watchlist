import { Star, Trash2 } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useThemeColors } from '@/theme/use-theme-colors';

// A watchlist row with swipe-to-action, tap, and long-press (peek):
//   swipe RIGHT (≥ +66px) → favorite     swipe LEFT (≤ −66px) → remove
//   tap → open detail      long-press (420ms) → peek
// Travel clamps to ±118px. Gesture Handler Pan + Reanimated (.get()/.set()).
const THRESHOLD = 66;
const MAX = 118;

type Props = {
  onTap: () => void;
  onFavorite: () => void;
  onRemove: () => void;
  onLongPress?: () => void;
  children: ReactNode;
};

export function SwipeRow({ onTap, onFavorite, onRemove, onLongPress, children }: Props) {
  const colors = useThemeColors();
  const x = useSharedValue(0);

  const pan = Gesture.Pan()
    .activeOffsetX([-9, 9]) // only claim on horizontal intent
    .failOffsetY([-7, 7]) // let vertical scroll win otherwise
    .onUpdate((e) => {
      x.set(Math.max(-MAX, Math.min(MAX, e.translationX)));
    })
    .onEnd(() => {
      if (x.get() <= -THRESHOLD) runOnJS(onRemove)();
      else if (x.get() >= THRESHOLD) runOnJS(onFavorite)();
      x.set(withTiming(0, { duration: 200 }));
    });

  const tap = Gesture.Tap()
    .maxDistance(8)
    .onEnd(() => runOnJS(onTap)());

  const long = Gesture.LongPress()
    .minDuration(420)
    .onStart(() => {
      if (onLongPress) runOnJS(onLongPress)();
    });

  const gesture = Gesture.Exclusive(pan, long, tap);

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const favStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [0, THRESHOLD], [0, 1], Extrapolation.CLAMP),
  }));
  const remStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [0, -THRESHOLD], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View style={[styles.clip, { borderBottomColor: colors.divider }]}>
      {/* reveal layer behind the row */}
      <View style={styles.reveal} pointerEvents="none">
        <Animated.View style={favStyle}>
          <Star size={18} color={colors.primary} fill={colors.primary} />
        </Animated.View>
        <Animated.View style={remStyle}>
          <Trash2 size={18} color={colors.error} />
        </Animated.View>
      </View>

      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.row, { backgroundColor: colors.background }, rowStyle]}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', borderBottomWidth: StyleSheet.hairlineWidth },
  reveal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
});
