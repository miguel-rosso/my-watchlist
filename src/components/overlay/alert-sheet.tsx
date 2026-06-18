import { LinearGradient } from 'expo-linear-gradient';
import { Bell, Minus, Plus, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedKeyboard, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStrings } from '@/i18n/use-strings';
import { useAlertFor, useAlertsActions } from '@/state/hooks/use-alerts';
import { useInstrument } from '@/state/hooks/use-market';
import { useAlertSheet, useUiActions } from '@/state/hooks/use-ui';
import { fonts, radius } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { Avatar } from '@/components/data-display/avatar';
import { PressableScale } from '@/components/ui/pressable-scale';
import { fmtNum, monogram } from '@/utils/format';

// Off-screen distance: bigger than any phone's sheet so translateY fully hides it when closed.
const SHEET_H = 800;
// Close by gesture on a fast downward flick OR a long-enough drag.
const DISMISS_VELOCITY = 500;
const DISMISS_DISTANCE = 120;

// Price-alert bottom sheet. Lives inside a native <Modal>: on iOS the modal is its own view
// hierarchy, so its OWN GestureHandlerRootView is what lets the Pan receive touches — as a plain
// overlay sibling of the Expo Router stack, iOS routed touches to the screens underneath and the
// gesture only half-worked. Two shared values keep React Compiler happy and the close glitch-free:
// `translateY` is animated ONLY by the open/close effect, `dragOffset` ONLY by the finger; on
// dismiss dragOffset eases back to 0 in sync with translateY sliding out, so the path is continuous
// from the drag point to off-screen (no snap).
export function AlertSheet() {
  const id = useAlertSheet();
  const { closeAlertSheet } = useUiActions();
  const open = !!id;
  // Keep the last id mounted while sliding closed (adjust-state-in-render, not an effect).
  const [displayId, setDisplayId] = useState<string | null>(id);
  if (id && id !== displayId) setDisplayId(id);

  const translateY = useSharedValue(SHEET_H);
  const dragOffset = useSharedValue(0);
  // Lift the sheet above the keyboard. useAnimatedKeyboard reports the live height on BOTH platforms;
  // without this the keyboard covers the input + "Set alert" button.
  const keyboard = useAnimatedKeyboard();

  useEffect(() => {
    // Only translateY is touched here. dragOffset is owned entirely by the gesture (set on drag,
    // eased to 0 on release) — resetting it here would instantly cancel that ease on a gesture-close
    // and snap the sheet up for a frame (the close "flash"). On close-complete, drop displayId so the
    // live-subscribed SheetBody unmounts (and the Modal hides) instead of re-rendering every tick.
    translateY.set(
      withTiming(open ? 0 : SHEET_H, { duration: 250, easing: Easing.out(Easing.cubic) }, (finished) => {
        'worklet';
        if (finished && !open) runOnJS(setDisplayId)(null);
      }),
    );
  }, [open, translateY]);

  // Openness 0..1 from translateY (1 = open) — drives backdrop fade and how much the keyboard lifts.
  const backdropStyle = useAnimatedStyle(() => ({ opacity: (1 - Math.min(translateY.get() / SHEET_H, 1)) * 0.5 }));
  const sheetStyle = useAnimatedStyle(() => {
    const openness = 1 - Math.min(translateY.get() / SHEET_H, 1);
    return { transform: [{ translateY: translateY.get() + dragOffset.get() - keyboard.height.get() * openness }] };
  });

  const pan = useMemo(
    () =>
      Gesture.Pan()
        // Follow the finger downward only; upward does nothing.
        .onUpdate((e) => dragOffset.set(Math.max(0, e.translationY)))
        .onEnd((e) => {
          if (e.velocityY > DISMISS_VELOCITY || e.translationY > DISMISS_DISTANCE) {
            // Ease the drag back to 0 over the same 250ms as the effect's slide-out so the combined
            // path stays continuous from here to off-screen.
            dragOffset.set(withTiming(0, { duration: 250, easing: Easing.out(Easing.cubic) }));
            runOnJS(closeAlertSheet)();
          } else {
            dragOffset.set(withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) }));
          }
        }),
    [dragOffset, closeAlertSheet],
  );

  return (
    <Modal visible={!!displayId} transparent animationType="none" onRequestClose={closeAlertSheet} statusBarTranslucent navigationBarTranslucent>
      {/* The modal is a separate native hierarchy; without this inner root the gestures never reach the sheet. */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={closeAlertSheet}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, backdropStyle]} />
        </Pressable>
        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.sheetWrap, sheetStyle]}>
            {displayId ? <SheetBody key={displayId} id={displayId} /> : null}
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

function SheetBody({ id }: { id: string }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const instrument = useInstrument(id);
  const alert = useAlertFor(id);
  const { t, locale } = useStrings();
  const { setAlert, removeAlert } = useAlertsActions();
  const { closeAlertSheet } = useUiActions();

  const dp = instrument?.dp ?? 2;
  const current = instrument?.price ?? 0;
  // Lazy init from the existing alert or the current price; the parent keys this body
  // by id, so it remounts (and re-initialises) whenever the sheet opens for a new asset.
  const [text, setText] = useState(() => (alert?.price ?? current).toFixed(dp));

  if (!instrument) return null;
  const parsed = parseFloat(text);
  const value = Number.isFinite(parsed) ? parsed : 0;
  const valid = value > 0; // don't let an empty/invalid field save a $0 alert
  const step = Math.max(Math.pow(10, -dp), current * 0.005);
  const bump = (dir: 1 | -1) => setText(Math.max(0, value + dir * step).toFixed(dp));

  return (
    <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 18, borderTopColor: colors.border }]}>
      <View style={[styles.grab, { backgroundColor: colors.border }]} />

      {/* header: bell + title on the left, close button on the right */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <View style={{ width: 31, height: 31, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryContainer }}>
            <Bell size={16} color={colors.primary} strokeWidth={1.8} />
          </View>
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 17, color: colors.onSurface }}>{t.priceAlert}</Text>
        </View>
        <Pressable
          onPress={closeAlertSheet}
          style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainer }}
        >
          <X size={13} color={colors.onSurfaceMuted} strokeWidth={2.4} />
        </Pressable>
      </View>

      <View style={[styles.chip, { backgroundColor: colors.surfaceContainer }]}>
        <Avatar id={instrument.id} mono={monogram(instrument)} size={38} elevated logoUrl={instrument.logoUrl} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 14.5, color: colors.onSurface }}>{instrument.name}</Text>
          <Text style={{ fontFamily: fonts.grotesk.regular, fontSize: 12, color: colors.onSurfaceFaint }}>{instrument.symbol}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 11, color: colors.onSurfaceFaint }}>{t.current}</Text>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 14, color: colors.onSurface, fontVariant: ['tabular-nums'] }}>{fmtNum(current, dp, locale)}</Text>
        </View>
      </View>

      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11, letterSpacing: 0.66, color: colors.onSurfaceFaint, marginBottom: 8 }}>{t.notifyAt}</Text>
      <View style={styles.stepper}>
        <StepButton Icon={Minus} onPress={() => bump(-1)} />
        {/* boxed value input with a "$" prefix */}
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            height: 54,
            borderRadius: 14,
            paddingHorizontal: 12,
            backgroundColor: colors.surfaceContainer,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ fontFamily: fonts.grotesk.regular, fontSize: 18, color: colors.onSurfaceFaint }}>$</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            keyboardType="decimal-pad"
            style={{ flex: 1, textAlign: 'center', fontFamily: fonts.grotesk.bold, fontSize: 21, color: colors.onSurface, fontVariant: ['tabular-nums'] }}
          />
        </View>
        <StepButton Icon={Plus} onPress={() => bump(1)} />
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        {[
          { label: '−5%', v: current * 0.95 },
          { label: t.current, v: current },
          { label: '+5%', v: current * 1.05 },
        ].map((q) => (
          <PressableScale
            key={q.label}
            onPress={() => setText(q.v.toFixed(dp))}
            style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border }}
          >
            <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 12.5, color: colors.onSurfaceMuted }}>{q.label}</Text>
          </PressableScale>
        ))}
      </View>

      {/* set alert — gold gradient */}
      <PressableScale
        onPress={() => {
          if (valid) setAlert(id, value);
        }}
        disabled={!valid}
        style={{ height: 52, borderRadius: 14, marginTop: 18, overflow: 'hidden', opacity: valid ? 1 : 0.5 }}
      >
        <LinearGradient colors={[colors.goldLight, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 15, color: colors.onPrimary }}>{t.setAlert}</Text>
        </LinearGradient>
      </PressableScale>

      {alert ? (
        <Pressable onPress={() => removeAlert(id)} style={{ height: 46, borderRadius: 14, marginTop: 10, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 14, color: colors.error }}>{t.removeAlert}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function StepButton({ Icon, onPress }: { Icon: typeof Minus; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <PressableScale onPress={onPress} style={{ width: 48, height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border }}>
      <Icon size={18} color={colors.onSurface} strokeWidth={2.6} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  sheet: {
    paddingHorizontal: 22,
    paddingTop: 6,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderTopWidth: 1,
  },
  grab: { width: 38, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderRadius: 14, marginBottom: 18 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
