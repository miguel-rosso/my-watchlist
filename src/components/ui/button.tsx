import { cn } from '@/utils/cn';
import { softHaptic } from '@/utils/haptics';
import { Children } from 'react';
import { Text } from 'react-native';
import { AnimatedPressable, usePressScale } from './press-scale';

// Botón base. Tres variantes cubren el 99% de los usos; los estilos se definen
// como tabla para que añadir una variante nueva sea una sola línea.
type Variant = 'primary' | 'secondary' | 'ghost';

const VARIANT_CONTAINER: Record<Variant, string> = {
  primary: 'bg-primary rounded-2xl px-5 py-4',
  secondary: 'bg-surface-container border border-divider rounded-2xl px-5 py-4',
  ghost: 'bg-transparent border border-divider rounded-xl px-3.5 py-2.5',
};

const VARIANT_TEXT: Record<Variant, string> = {
  primary: 'text-on-primary font-semibold text-[15px]',
  secondary: 'text-on-surface font-medium text-[15px]',
  ghost: 'text-on-surface-muted font-medium text-[13px]',
};

interface Props {
  variant: Variant;
  onPress?: () => void;
  className?: string;
  textClassName?: string;
  children: React.ReactNode;
  disabled?: boolean;
  // Suprime el haptic automático. Para botones cuyo haptic ya lo dispara otra
  // lógica (p. ej. una transición o navegación), evitando que vibre dos veces.
  noHaptic?: boolean;
}

export function Button({ variant, onPress, className, textClassName, children, disabled, noHaptic }: Props) {
  // Scale 0.04 + opacity 0.15 al pulsar (baja a 0.85). El hook también gestiona
  // la opacidad del estado disabled con fade suave de 150ms.
  const press = usePressScale(0.04, 0.15, disabled);
  // Las variantes de acción (primary y ghost) disparan haptic; secondary
  // (escape/cancelar) no. noHaptic lo suprime caso a caso.
  const handle = () => {
    if (variant !== 'secondary' && !noHaptic) {
      softHaptic();
    }
    onPress?.();
  };
  // Trata children como texto si todos son primitivos (string/number),
  // así soporta tanto "Hola" como ["Hola ", name, " ", time].
  const allPrimitive = Children.toArray(children).every((c) => typeof c === 'string' || typeof c === 'number');
  return (
    <AnimatedPressable
      onPress={disabled ? undefined : handle}
      onPressIn={disabled ? undefined : press.onPressIn}
      onPressOut={disabled ? undefined : press.onPressOut}
      style={press.animatedStyle}
      className={cn(VARIANT_CONTAINER[variant], className)}
    >
      {allPrimitive ? <Text className={cn(VARIANT_TEXT[variant], 'text-center', textClassName)}>{children}</Text> : children}
    </AnimatedPressable>
  );
}
