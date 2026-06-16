import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

// Pressable animable: necesario para que `style` acepte estilos de Reanimated.
export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Spring de press: damping alto evita oscilación; mass baja lo hace snappy.
const PRESS_SPRING = { damping: 18, stiffness: 280, mass: 0.6 } as const;
// Cuánto baja la opacidad cuando `disabled=true` (1.0 → 0.55).
const DISABLED_OPACITY_DROP = 0.45;

// Hook de feedback al pulsar: scale (siempre) + opacity (opcional al pulsar) +
// transición a estado disabled (opcional). `amount` reduce escala
// Todo corre en UI thread vía Reanimated; el animatedStyle se debepasar SIEMPRE al view (incluso disabled)
// si lo quitas, Reanimated deja colgado el último valor escrito.
export function usePressScale(amount: number, opacityAmount = 0, disabled = false) {
  const pressed = useSharedValue(0);
  const disabledProgress = useSharedValue(disabled ? 1 : 0);

  // `.get()`/`.set()` en vez de `.value`: React Compiler (activado en este repo) no permite
  // mutar el retorno de un hook. Reanimated expone estos accesores para ser compiler-friendly.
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
