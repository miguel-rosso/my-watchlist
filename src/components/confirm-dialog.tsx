import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { PressableScale } from '@/components/ui/pressable-scale';
import { fonts, radius } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Tints the confirm button with the error role (logout, delete, …). */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// Centered confirm dialog — custom (no native Alert) to keep the dark aesthetic.
// Backdrop fade + card scale/fade via Reanimated; stays mounted only while animating
// in or out (drops to null on close-complete so it doesn't sit in the tree). Lives
// inside its caller screen; the caller must avoid mutating the navigator while it is
// open on Android (see the sign-out flow in profile-view).
export function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel, destructive, onConfirm, onCancel }: Props) {
  const colors = useThemeColors();
  const open = useSharedValue(0);
  // Keep mounted through the close animation (adjust-state-in-render, not an effect).
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    open.set(
      withTiming(visible ? 1 : 0, { duration: visible ? 200 : 160 }, (finished) => {
        'worklet';
        if (finished && !visible) runOnJS(setMounted)(false);
      }),
    );
  }, [visible, open]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: open.get() * 0.6 }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: open.get(),
    transform: [{ scale: 0.94 + open.get() * 0.06 }],
  }));

  if (!mounted) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityRole="button" accessibilityLabel={cancelLabel} />
      </Animated.View>
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, cardStyle]}>
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 18, color: colors.onSurface, marginBottom: 8 }}>{title}</Text>
          <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 14, lineHeight: 20, color: colors.onSurfaceMuted, marginBottom: 22 }}>
            {message}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <PressableScale
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              style={{ flex: 1, height: 48, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceContainer }}
            >
              <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 14.5, color: colors.onSurface }}>{cancelLabel}</Text>
            </PressableScale>
            <PressableScale
              onPress={onConfirm}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              style={{ flex: 1, height: 48, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: destructive ? colors.errorContainer : colors.primaryContainer }}
            >
              <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 14.5, color: destructive ? colors.error : colors.primary }}>{confirmLabel}</Text>
            </PressableScale>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 32 },
  card: { width: '100%', maxWidth: 380, borderRadius: radius.card, borderWidth: 1, padding: 22 },
});
