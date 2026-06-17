import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { interp, type Strings } from '@/i18n/strings';
import { fonts, radius } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { fmtPct } from '@/utils/format';
import { GlowBlob } from '@/components/decoration/glow-backdrop';
import { LiveDot } from '@/components/feedback/live-dot';
import { useCountUp } from '@/hooks/use-count-up';

// WATCHLIST · 24H AVG card — rebuilt 1:1 from the prototype markup (158deg
// surface2→surface gradient, top-left radial highlight, 55% shimmer; the avg % and
// "across N" share one baseline row; gaining=gold / declining=faint, edge-to-edge).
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

  // 55%-wide highlight that crosses once (translateX −130%→340%) then holds off-screen.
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
      style={{ borderRadius: radius.card, overflow: 'hidden', marginTop: 14, borderWidth: 1, borderColor: colors.border }}
    >
      {/* 158deg surface2→surface gradient (the prototype's exact card background) */}
      <LinearGradient colors={[colors.surfaceContainer, colors.surface]} start={{ x: 0, y: 0 }} end={{ x: 0.42, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* very subtle top-left radial highlight (white at 0% 0%) */}
      <View style={{ position: 'absolute', top: -170, left: -170 }} pointerEvents="none">
        <GlowBlob color="#ffffff" size={330} opacity={0.05} />
      </View>
      {/* inset top highlight (box-shadow: inset 0 1px 0 rgba(255,255,255,0.05)) */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.05)' }} />
      {/* shimmer sweep band */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '55%' }, sweepStyle]}>
        <LinearGradient
          colors={['transparent', 'rgba(255,255,255,0.07)', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.2 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <View style={{ padding: 18 }}>
        {/* label + connection */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11, letterSpacing: 0.88, color: colors.onSurfaceFaint }}>{t.avgLabel}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <LiveDot live={live} size={6} />
            <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 10, letterSpacing: 0.8, color: live ? colors.success : colors.warning }}>
              {live ? t.live : t.recon}
            </Text>
          </View>
        </View>

        {/* big avg % + "across N" on one baseline row */}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 9 }}>
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 34, letterSpacing: -0.68, color: avgColor, fontVariant: ['tabular-nums'] }}>
            {fmtPct(shownAvg)}
          </Text>
          <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 13, color: colors.onSurfaceMuted }}>{interp(t.across, n)}</Text>
        </View>

        {/* gainers/total progress bar */}
        <View style={{ height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.35)', marginTop: 15 }}>
          <Animated.View style={[{ height: '100%' }, barStyle]}>
            <LinearGradient colors={[colors.goldLight, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
          </Animated.View>
        </View>

        {/* gaining (gold) / declining (faint), spread to the edges */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 }}>
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12, color: colors.primary }}>{interp(t.gaining, gainers)}</Text>
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12, color: colors.onSurfaceFaint }}>{interp(t.declining, decliners)}</Text>
        </View>
      </View>
    </View>
  );
}
