import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

// Animatable Pressable so `style` accepts Reanimated styles.
export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// High damping avoids oscillation; low mass makes it snappy.
const PRESS_SPRING = { damping: 18, stiffness: 280, mass: 0.6 } as const;
// Opacity drop when `disabled=true` (1.0 → 0.55).
const DISABLED_OPACITY_DROP = 0.45;

// Press-feedback hook: animatedStyle + onPressIn/onPressOut (scale always, opacity optional on press, optional
// disabled transition). Caveat: animatedStyle must ALWAYS be passed (even when disabled) or Reanimated leaves
// the last written value stuck.
export function usePressScale(amount: number, opacityAmount = 0, disabled = false) {
  const pressed = useSharedValue(0);
  const disabledProgress = useSharedValue(disabled ? 1 : 0);

  // `.get()`/`.set()` not `.value`: React Compiler forbids mutating a hook's return value; these accessors
  // are the compiler-friendly path.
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
