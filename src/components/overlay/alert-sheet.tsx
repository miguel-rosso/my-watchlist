import { LinearGradient } from 'expo-linear-gradient';
import { Bell, Minus, Plus, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedKeyboard, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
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

// Over-estimate the sheet height so translateY fully hides it when closed (sheetUp
// is translateY(100%) in the prototype; a too-small value would leave it peeking).
const SHEET_H = 520;
const DISMISS = 120;

// Price-alert bottom sheet — custom (no gorhom): a translateY slide + a Pan that
// follows the finger and dismisses past 120px. Store-driven via `ui.alertSheet`.
export function AlertSheet() {
  const id = useAlertSheet();
  const { closeAlertSheet } = useUiActions();
  // Keep the last id while sliding closed (adjust-state-in-render, not an effect).
  const [displayId, setDisplayId] = useState<string | null>(id);
  if (id && id !== displayId) setDisplayId(id);
  const open = useSharedValue(0);
  const dragY = useSharedValue(0);
  // Lift the sheet above the on-screen keyboard. useAnimatedKeyboard reports the live
  // keyboard height on BOTH platforms (the sheet is an absolute overlay outside the
  // navigator, so neither iOS nor Android moves it for us — without this the keyboard
  // covers the input + "Set alert" button).
  const keyboard = useAnimatedKeyboard();

  useEffect(() => {
    dragY.set(0);
    // Prototype sheetUp ~.32s. On close-complete, drop displayId so the live-subscribed
    // SheetBody unmounts instead of staying mounted (and re-rendering every market tick).
    open.set(
      withTiming(id ? 1 : 0, { duration: id ? 320 : 240 }, (finished) => {
        'worklet';
        if (finished && !id) runOnJS(setDisplayId)(null);
      }),
    );
  }, [id, open, dragY]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: open.get() * 0.5 }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - open.get()) * SHEET_H + dragY.get() - keyboard.height.get() * open.get() }],
  }));

  const pan = Gesture.Pan()
    // Only claim a downward drag; let horizontal moves / taps reach the input + buttons.
    .activeOffsetY([8, 9999])
    .failOffsetX([-12, 12])
    .onUpdate((e) => dragY.set(Math.max(0, e.translationY)))
    .onEnd(() => {
      if (dragY.get() > DISMISS) runOnJS(closeAlertSheet)();
      else dragY.set(withTiming(0, { duration: 180 }));
    });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={id ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={closeAlertSheet} />
      </Animated.View>
      <Animated.View style={[styles.sheetWrap, sheetStyle]}>
        <GestureDetector gesture={pan}>
          <View collapsable={false}>{displayId ? <SheetBody key={displayId} id={displayId} /> : null}</View>
        </GestureDetector>
      </Animated.View>
    </View>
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
        <Avatar id={instrument.id} mono={monogram(instrument)} size={38} elevated />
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
