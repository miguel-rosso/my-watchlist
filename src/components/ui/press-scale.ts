import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

// Animatable Pressable: needed so `style` accepts Reanimated styles.
export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Press spring: high damping avoids oscillation; low mass makes it snappy.
const PRESS_SPRING = { damping: 18, stiffness: 280, mass: 0.6 } as const;
// How much opacity drops when `disabled=true` (1.0 → 0.55).
const DISABLED_OPACITY_DROP = 0.45;

// Press-feedback hook: returns animatedStyle + onPressIn/onPressOut (scale always,
// opacity optional on press, plus an optional transition to disabled). Caveat:
// animatedStyle must ALWAYS be passed to the Animated component (even when disabled);
// drop it and Reanimated leaves the last written value stuck.
export function usePressScale(amount: number, opacityAmount = 0, disabled = false) {
  const pressed = useSharedValue(0);
  const disabledProgress = useSharedValue(disabled ? 1 : 0);

  // `.get()`/`.set()` instead of `.value`: React Compiler (enabled in this repo) forbids
  // mutating a hook's return value. Reanimated exposes these accessors to be compiler-friendly.
  useEffect(() => {
    disabledProgress.set(withTiming(disabled ? 1 : 0, { duration: 150 }));
  }, [disabled, disabledProgress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.get() * amount }],
    opacity: 1 - pressed.get() * opacityAmount - disabledProgress.get() * DISABLED_OPACITY_DROP,
  }));
  const onPressIn = () => {
    pressed.set(withSpring(1, PRESS_SPRING));
  };
  const onPressOut = () => {
    pressed.set(withSpring(0, PRESS_SPRING));
  };
  return { animatedStyle, onPressIn, onPressOut };
}
