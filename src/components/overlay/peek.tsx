import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, ChevronRight, Minus, Plus, Star } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Path, Polyline, Stop } from 'react-native-svg';

import { useStrings } from '@/i18n/use-strings';
import { useFavoritesActions, useIsFav } from '@/state/hooks/use-favorites';
import { useInstrument } from '@/state/hooks/use-market';
import { usePeekId, useUiActions } from '@/state/hooks/use-ui';
import { useIsWatched, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { sparkPoints } from '@/utils/chart';
import { changePct, fmtPct, fmtPrice, monogram } from '@/utils/format';
import { selectHaptic } from '@/utils/haptics';
import { Avatar } from '@/components/data-display/avatar';
import { GlassBar } from '@/components/layout/glass-bar';

// Long-press peek preview: a centered card over a blurred dim backdrop. Store-driven (`ui.peekId`).
// Tap the backdrop to close.
export function Peek() {
  const peekId = usePeekId();
  const { closePeek } = useUiActions();
  // Keep the last id while closing (card stays during the fade-out). Adjusting state during render is
  // the React-endorsed pattern here, not an effect.
  const [displayId, setDisplayId] = useState<string | null>(peekId);
  if (peekId && peekId !== displayId) setDisplayId(peekId);

  const open = useSharedValue(0);
  useEffect(() => {
    // Prototype peekIn ~.34s. On close-complete, drop displayId so the live-subscribed PeekCard
    // (useInstrument) unmounts instead of re-rendering every tick while invisible.
    open.set(
      withTiming(peekId ? 1 : 0, { duration: peekId ? 340 : 200 }, (finished) => {
        'worklet';
        if (finished && !peekId) runOnJS(setDisplayId)(null);
      }),
    );
  }, [peekId, open]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: open.get() }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: open.get(), transform: [{ scale: 0.84 + open.get() * 0.16 }] }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={peekId ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
        <GlassBar blur={7} style={StyleSheet.absoluteFill}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closePeek} />
        </GlassBar>
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 30 }]} pointerEvents="box-none">
        {displayId ? (
          <Animated.View style={cardStyle}>
            <PeekCard id={displayId} onClose={closePeek} />
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

function PeekCard({ id, onClose }: { id: string; onClose: () => void }) {
  const colors = useThemeColors();
  const router = useRouter();
  const instrument = useInstrument(id);
  const isFav = useIsFav(id);
  const isWatched = useIsWatched(id);
  const { t, locale } = useStrings();
  const { toggleFav } = useFavoritesActions();
  const { toggleWatch } = useWatchlistActions();
  const { openAlertSheet } = useUiActions();

  if (!instrument) return null;
  const chg = changePct(instrument);
  const up = chg >= 0;
  const col = up ? colors.success : colors.error;

  // 280×72 area chart (line in the top 62, area filled to the baseline).
  const { pts } = sparkPoints(instrument.spark, 280, 62);
  const area = `M${pts.split(' ').join(' L')} L280,72 L0,72 Z`;

  const plainBtn: ViewStyle = {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.border,
  };

  return (
    <View
      style={{
        borderRadius: 24,
        ...Platform.select({
          ios: { shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 30, shadowOffset: { width: 0, height: 24 } },
          android: { elevation: 24 },
        }),
      }}
    >
      <View style={{ width: 312, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
      {/* 180deg surface gradient + inset top highlight (the prototype's card field) */}
      <LinearGradient colors={['rgba(28,32,39,0.98)', 'rgba(17,20,26,0.98)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />

      {/* header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingTop: 18 }}>
        <Avatar id={instrument.id} mono={monogram(instrument)} size={46} elevated logoUrl={instrument.logoUrl} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.bold, fontSize: 17, color: colors.onSurface }}>{instrument.name}</Text>
          <Text style={{ fontFamily: fonts.grotesk.regular, fontSize: 12, color: colors.onSurfaceFaint, marginTop: 1 }}>{instrument.symbol}</Text>
        </View>
      </View>

      {/* big price + change pill */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 18, paddingTop: 14 }}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 28, lineHeight: 28, letterSpacing: -0.56, color: colors.onSurface, fontVariant: ['tabular-nums'] }}>
          {fmtPrice(instrument, locale)}
        </Text>
        <View style={{ marginBottom: 2, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, backgroundColor: up ? colors.successContainer : colors.errorContainer }}>
          <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12.5, color: col, fontVariant: ['tabular-nums'] }}>{fmtPct(chg)}</Text>
        </View>
      </View>

      {/* area chart */}
      <Svg viewBox="0 0 280 72" width="100%" height={62} style={{ marginTop: 10, overflow: 'visible' }}>
        <Defs>
          <SvgLinearGradient id="peekArea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={col} stopOpacity={0.28} />
            <Stop offset="100%" stopColor={col} stopOpacity={0} />
          </SvgLinearGradient>
        </Defs>
        <Path d={area} fill="url(#peekArea)" />
        <Polyline points={pts} fill="none" stroke={col} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </Svg>

      {/* actions: fav · alert · watch (icon-only) + Open */}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 16 }}>
        <Pressable onPress={() => { selectHaptic(); toggleFav(id); }} style={plainBtn}>
          <Star size={20} color={isFav ? colors.primary : colors.onSurfaceMuted} fill={isFav ? colors.primary : 'transparent'} strokeWidth={1.6} />
        </Pressable>
        <Pressable onPress={() => { onClose(); openAlertSheet(id); }} style={plainBtn}>
          <Bell size={20} color={colors.onSurfaceMuted} strokeWidth={1.7} />
        </Pressable>
        <Pressable
          onPress={() => { selectHaptic(); toggleWatch(id); }}
          style={{ flex: 1, paddingVertical: 11, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryContainer }}
        >
          {isWatched ? <Minus size={20} color={colors.primary} strokeWidth={2.4} /> : <Plus size={20} color={colors.primary} strokeWidth={2.4} />}
        </Pressable>
        <Pressable
          onPress={() => { onClose(); router.push({ pathname: '/detail', params: { id } }); }}
          style={{ flex: 1.6, borderRadius: 13, overflow: 'hidden' }}
        >
          <LinearGradient
            colors={[colors.goldLight, colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11 }}
          >
            <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 13, color: colors.onPrimary }}>{t.openBtn}</Text>
            <ChevronRight size={15} color={colors.onPrimary} strokeWidth={2.4} />
          </LinearGradient>
        </Pressable>
      </View>
      </View>
    </View>
  );
}
