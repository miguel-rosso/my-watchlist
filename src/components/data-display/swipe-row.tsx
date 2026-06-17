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

import { AnimatedPressable, usePressScale } from '@/components/ui/press-scale';

// A watchlist row with swipe-to-action, tap, and an OPTIONAL long-press:
//   swipe RIGHT (≥ +66px) → favorite     swipe LEFT (≤ −66px) → remove
//   tap → open detail      long-press → onLongPress (opt-in; default 420ms, see longPressMs)
// onLongPress is omitted in normal mode and only wired up in reorder mode (as the drag
// pick-up). Travel clamps to ±118px. Gesture Handler Pan + Reanimated (.get()/.set()).
//
// Taps are handled by a plain RN <Pressable> (not an RNGH Tap gesture): an RNGH Tap
// fires IN ADDITION to nested Pressables (the avatar/star), so tapping the star also
// navigated. With a Pressable, RN responder negotiation lets the innermost target win,
// and the pan/long-press gestures cancel the press when they activate.
//
// The Pressable is animated (usePressScale) so the row gets the same subtle scale(0.985)
// press feedback as the favorites/search rows. When the pan/long-press claims the touch,
// RN fires onPressOut and the spring releases the scale — feedback and gesture coexist.
const THRESHOLD = 66;
const MAX = 118;

type Props = {
  onTap: () => void;
  onFavorite: () => void;
  onRemove: () => void;
  onLongPress?: () => void;
  /** Disable horizontal swipe (e.g. while in reorder mode). Default true. */
  swipeEnabled?: boolean;
  /** Disable tap-to-open (e.g. while in reorder mode). Default true. */
  tapEnabled?: boolean;
  /** Long-press duration before onLongPress fires. Default 420ms. */
  longPressMs?: number;
  children: ReactNode;
};

export function SwipeRow({
  onTap,
  onFavorite,
  onRemove,
  onLongPress,
  swipeEnabled = true,
  tapEnabled = true,
  longPressMs = 420,
  children,
}: Props) {
  const colors = useThemeColors();
  const x = useSharedValue(0);
  // Subtle press feedback, matching favorites/search rows (scaleAmount 0.015 ≈ scale(0.985)).
  const press = usePressScale(0.015);

  const pan = Gesture.Pan()
    .enabled(swipeEnabled)
    .activeOffsetX([-9, 9]) // only claim on horizontal intent
    .failOffsetY([-7, 7]) // let vertical scroll / reorder-drag win otherwise
    .onUpdate((e) => {
      x.set(Math.max(-MAX, Math.min(MAX, e.translationX)));
    })
    .onEnd(() => {
      if (x.get() <= -THRESHOLD) runOnJS(onRemove)();
      else if (x.get() >= THRESHOLD) runOnJS(onFavorite)();
      x.set(withTiming(0, { duration: 200 }));
    });

  // Pick-up (onLongPress) is fired by the inner RN <Pressable> below, NOT by an RNGH
  // LongPress gesture. The reorder library drives the drag from its own list-level pan
  // (an ancestor GestureDetector); an RNGH LongPress here would WIN/claim the touch on
  // activation and cancel that ancestor pan, so the row only moved after lifting and
  // re-pressing. A Pressable's onLongPress is a JS-responder timer that never claims the
  // touch from RNGH, so the same finger keeps feeding the list pan — seamless pick-up,
  // exactly like the favorites screen. The horizontal swipe stays an RNGH pan and
  // coexists because it lives on the orthogonal axis.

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

      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, { backgroundColor: colors.background }, rowStyle]}>
          <AnimatedPressable
            style={[styles.press, press.animatedStyle]}
            onPressIn={press.onPressIn}
            onPressOut={press.onPressOut}
            onPress={tapEnabled ? onTap : undefined}
            onLongPress={onLongPress}
            delayLongPress={longPressMs}
          >
            {children}
          </AnimatedPressable>
        </Animated.View>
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
  press: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
});
