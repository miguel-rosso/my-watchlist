import type { ReactNode } from 'react';
import type { GestureResponderEvent, PressableProps, StyleProp, ViewStyle } from 'react-native';

import { AnimatedPressable, usePressScale } from './press-scale';

// Drop-in Pressable wrapping usePressScale so every tappable surface shares the same spring feel.
// scaleAmount 0.08 ≈ scale(0.92), the prototype's press feedback.
type Props = Omit<PressableProps, 'style'> & {
  className?: string;
  style?: StyleProp<ViewStyle>;
  scaleAmount?: number;
  children?: ReactNode;
};

export function PressableScale({
  scaleAmount = 0.08,
  disabled,
  style,
  className,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: Props) {
  const press = usePressScale(scaleAmount, 0, disabled ?? undefined);
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e: GestureResponderEvent) => {
        press.onPressIn();
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        press.onPressOut();
        onPressOut?.(e);
      }}
      className={className}
      style={[press.animatedStyle, style]}
    >
      {children}
    </AnimatedPressable>
  );
}
