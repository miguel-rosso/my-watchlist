import { Star, Trash2, X } from 'lucide-react-native';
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
//   tap → open detail      long-press → onLongPress (opt-in, default 420ms, see longPressMs)
// onLongPress is wired up only in reorder mode (as the drag pick-up). Travel clamps to ±118px.
// Gesture Handler Pan + Reanimated (.get()/.set()).
//
// Taps use a plain RN <Pressable>, not an RNGH Tap gesture: an RNGH Tap fires IN ADDITION to nested
// Pressables (avatar/star), so tapping the star also navigated. With a Pressable, RN responder
// negotiation lets the innermost target win, and the pan/long-press cancel the press on activation.
//
// The Pressable is animated (usePressScale) for the same subtle scale(0.985) feedback as the
// favorites/search rows. When the pan/long-press claims the touch, RN fires onPressOut and the spring
// releases the scale — feedback and gesture coexist.
const THRESHOLD = 66;
const MAX = 118;

type Props = {
  onTap: () => void;
  onFavorite: () => void;
  onRemove: () => void;
  onLongPress?: () => void;
  /** Whether the row is already a favorite. When true the swipe-right reveal shows the filled star with a
   *  small X cancel-badge (the gesture will REMOVE the favorite); when false it shows the filled star alone
   *  (the gesture will ADD it). */
  isFavorite?: boolean;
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
  isFavorite = false,
  swipeEnabled = true,
  tapEnabled = true,
  longPressMs = 420,
  children,
}: Props) {
  const colors = useThemeColors();
  const x = useSharedValue(0);
  // Press feedback matching favorites/search rows (0.015 ≈ scale(0.985)).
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

  // Pick-up (onLongPress) fires from the inner RN <Pressable> below, NOT an RNGH LongPress. The
  // reorder library drives the drag from its own list-level pan (an ancestor GestureDetector); an
  // RNGH LongPress here would claim the touch on activation and cancel that ancestor pan, so the row
  // only moved after re-pressing. A Pressable's onLongPress is a JS-responder timer that never claims
  // the touch from RNGH, so the same finger keeps feeding the list pan — seamless pick-up. The
  // horizontal swipe stays an RNGH pan and coexists on the orthogonal axis.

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
          <View>
            <Star size={18} color={colors.primary} fill={colors.primary} />
            {/* already a favorite → swipe will REMOVE it: filled star + X badge ("cancel fav") */}
            {isFavorite && (
              <View
                style={[
                  styles.cancelBadge,
                  { backgroundColor: colors.error, borderColor: colors.background },
                ]}
              >
                <X size={8} color={colors.background} strokeWidth={3.5} />
              </View>
            )}
          </View>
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
  cancelBadge: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 13,
    height: 13,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
