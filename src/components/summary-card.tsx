import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { interp, type Strings } from '@/i18n/strings';
import { fonts, radius } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { fmtPct } from '@/utils/format';
import { LiveDot } from './live-dot';
import { useCountUp } from './use-count-up';

// WATCHLIST · 24H AVG card: surface2→surface gradient + inset highlight + a slow
// highlight sweep, a LIVE/RECONNECTING dot, the big avg % (counts up on open then
// tracks live), a gold gainers/total progress bar, and the gaining/declining counts.
export function SummaryCard({
  avg,
  gainers,
  decliners,
  n,
  up,
  live,
  t,
}: {
  avg: number;
  gainers: number;
  decliners: number;
  n: number;
  up: boolean;
  live: boolean;
  t: Strings;
}) {
  const colors = useThemeColors();
  const avgColor = up ? colors.success : colors.error;

  // Count up from 0 once on open, then show the live value.
  const [initial] = useState(avg);
  const counted = useCountUp(initial, 760);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setDone(true), 800);
    return () => clearTimeout(id);
  }, []);
  const shownAvg = done ? avg : counted;

  const progress = useSharedValue(0);
  const target = n ? gainers / n : 0;
  useEffect(() => {
    progress.set(withTiming(target, { duration: 600, easing: Easing.out(Easing.cubic) }));
  }, [target, progress]);
  const barStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  // Highlight sweep: a 55%-wide band crosses once in the first 55% of the cycle (the
  // prototype's shimmer keyframe: translateX −130% → 340%), then holds off-screen.
  const cardW = useSharedValue(0);
  const sweep = useSharedValue(0);
  useEffect(() => {
    sweep.set(withRepeat(withTiming(1, { duration: 7000, easing: Easing.linear }), -1, false));
  }, [sweep]);
  const sweepStyle = useAnimatedStyle(() => {
    const w = cardW.get() || 320;
    const p = Math.min(1, sweep.get() / 0.55);
    return { transform: [{ translateX: -w * 1.3 + p * (w * 4.7) }] };
  });

  return (
    <View
      onLayout={(e) => cardW.set(e.nativeEvent.layout.width)}
      style={{ borderRadius: radius.card, overflow: 'hidden', marginTop: 6, borderWidth: 1, borderColor: colors.border }}
    >
      <LinearGradient colors={[colors.surfaceContainer, colors.surface]} start={{ x: 0, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* inset top highlight */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.05)' }} />
      {/* sweep band */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '55%' }, sweepStyle]}>
        <LinearGradient
          colors={['transparent', 'rgba(255,255,255,0.07)', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.2 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <View style={{ padding: 18, gap: 9 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11, letterSpacing: 0.6, color: colors.onSurfaceMuted }}>{t.avgLabel}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <LiveDot live={live} />
            <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 10, letterSpacing: 0.6, color: live ? colors.success : colors.warning }}>
              {live ? t.live : t.recon}
            </Text>
          </View>
        </View>

        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 34, letterSpacing: -0.68, color: avgColor, fontVariant: ['tabular-nums'] }}>
          {fmtPct(shownAvg)}
        </Text>
        <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 13, color: colors.onSurfaceFaint }}>{interp(t.across, n)}</Text>

        <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden', marginTop: 4 }}>
          <Animated.View style={[{ height: '100%', borderRadius: 3 }, barStyle]}>
            <LinearGradient colors={[colors.goldLight, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
          </Animated.View>
        </View>

        <View style={{ flexDirection: 'row', gap: 16, marginTop: 2 }}>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 12.5, color: colors.success, fontVariant: ['tabular-nums'] }}>
            {interp(t.gaining, gainers)}
          </Text>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 12.5, color: colors.error, fontVariant: ['tabular-nums'] }}>
            {interp(t.declining, decliners)}
          </Text>
        </View>
      </View>
    </View>
  );
}
