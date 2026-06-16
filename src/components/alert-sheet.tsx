import { Minus, Plus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStrings } from '@/i18n/use-strings';
import { useAlertFor, useAlertsActions } from '@/state/hooks/use-alerts';
import { useInstrument } from '@/state/hooks/use-market';
import { useAlertSheet, useUiActions } from '@/state/hooks/use-ui';
import { fonts, radius } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { Avatar } from './avatar';
import { PressableScale } from './ui/pressable-scale';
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
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - open.get()) * SHEET_H + dragY.get() }] }));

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
    <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 18, borderColor: colors.border }]}>
      <View style={[styles.grab, { backgroundColor: colors.onSurfaceDim }]} />
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 19, color: colors.onSurface, textAlign: 'center' }}>{t.priceAlert}</Text>

      <View style={[styles.chip, { backgroundColor: colors.surfaceContainer, borderColor: colors.border }]}>
        <Avatar id={instrument.id} mono={monogram(instrument)} size={34} elevated />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 14, color: colors.onSurface }}>{instrument.name}</Text>
          <Text style={{ fontFamily: fonts.grotesk.regular, fontSize: 12, color: colors.onSurfaceFaint }}>{instrument.symbol}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 10.5, letterSpacing: 0.6, color: colors.onSurfaceFaint }}>{t.current}</Text>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 14, color: colors.onSurface, fontVariant: ['tabular-nums'] }}>{fmtNum(current, dp, locale)}</Text>
        </View>
      </View>

      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11, letterSpacing: 0.77, color: colors.onSurfaceMuted, marginTop: 18 }}>{t.notifyAt}</Text>
      <View style={styles.stepper}>
        <StepButton Icon={Minus} onPress={() => bump(-1)} />
        <TextInput
          value={text}
          onChangeText={setText}
          keyboardType="decimal-pad"
          style={{ flex: 1, textAlign: 'center', fontFamily: fonts.grotesk.bold, fontSize: 26, color: colors.onSurface }}
        />
        <StepButton Icon={Plus} onPress={() => bump(1)} />
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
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
            <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: colors.onSurfaceMuted }}>{q.label}</Text>
          </PressableScale>
        ))}
      </View>

      <PressableScale
        onPress={() => {
          if (valid) setAlert(id, value);
        }}
        disabled={!valid}
        style={{ height: 52, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 18 }}
      >
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 15, color: colors.onPrimary }}>{t.setAlert}</Text>
      </PressableScale>

      {alert ? (
        <Pressable onPress={() => removeAlert(id)} style={{ alignItems: 'center', paddingVertical: 12 }}>
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 14, color: colors.error }}>{t.removeAlert}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function StepButton({ Icon, onPress }: { Icon: typeof Minus; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <PressableScale onPress={onPress} style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border }}>
      <Icon size={22} color={colors.onSurface} strokeWidth={2} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  sheet: {
    paddingHorizontal: 22,
    paddingTop: 12,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: StyleSheet.hairlineWidth,
  },
  grab: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16, opacity: 0.5 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1, marginTop: 16 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
});
