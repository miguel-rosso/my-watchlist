import { useRouter } from 'expo-router';
import { ArrowUpRight, Bell, Check, Plus, Star } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useStrings } from '@/i18n/use-strings';
import { useFavoritesActions, useIsFav } from '@/state/hooks/use-favorites';
import { useInstrument } from '@/state/hooks/use-market';
import { usePeekId, useUiActions } from '@/state/hooks/use-ui';
import { useIsWatched, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { changePct, fmtPct, fmtPrice, monogram } from '@/utils/format';
import { selectHaptic } from '@/utils/haptics';
import { Avatar } from './avatar';
import { GlassBar } from './glass-bar';
import { Sparkline } from './sparkline';

// Long-press peek preview: a centered card over a blurred dim backdrop. Store-driven
// (`ui.peekId`). Tap the backdrop to close.
export function Peek() {
  const peekId = usePeekId();
  const { closePeek } = useUiActions();
  // Keep the last id while closing (so the card stays during the fade-out). Adjusting
  // state during render is the React-endorsed pattern here, not an effect.
  const [displayId, setDisplayId] = useState<string | null>(peekId);
  if (peekId && peekId !== displayId) setDisplayId(peekId);

  const open = useSharedValue(0);
  useEffect(() => {
    // Prototype peekIn ~.34s. On close-complete, drop displayId so the live-subscribed
    // PeekCard (useInstrument + Sparkline) unmounts instead of re-rendering every tick
    // while invisible. A reopen mid-close cancels this (finished=false) + repopulates.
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
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 28 }]} pointerEvents="box-none">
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

  return (
    <View style={{ width: 312, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar id={instrument.id} mono={monogram(instrument)} size={44} elevated />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.bold, fontSize: 16, color: colors.onSurface }}>{instrument.name}</Text>
          <Text style={{ fontFamily: fonts.grotesk.regular, fontSize: 12, color: colors.onSurfaceFaint }}>{instrument.symbol}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 16, color: colors.onSurface, fontVariant: ['tabular-nums'] }}>{fmtPrice(instrument, locale)}</Text>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 12, color: col, fontVariant: ['tabular-nums'] }}>{fmtPct(chg)}</Text>
        </View>
      </View>

      <View style={{ marginTop: 14, alignItems: 'center' }}>
        <Sparkline data={instrument.spark} color={col} width={280} height={72} />
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
        <PeekAction Icon={Star} label={t.tFav} active={isFav} onPress={() => { selectHaptic(); toggleFav(id); }} />
        <PeekAction Icon={Bell} label={t.priceAlert} onPress={() => { onClose(); openAlertSheet(id); }} />
        <PeekAction Icon={isWatched ? Check : Plus} label={isWatched ? t.added : t.add} active={isWatched} onPress={() => { selectHaptic(); toggleWatch(id); }} />
        <PeekAction Icon={ArrowUpRight} label={t.openBtn} onPress={() => { onClose(); router.push({ pathname: '/detail', params: { id } }); }} />
      </View>
    </View>
  );
}

function PeekAction({ Icon, label, active, onPress }: { Icon: typeof Star; label: string; active?: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
      <View style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.primaryContainer : colors.surfaceContainer, borderWidth: 1, borderColor: active ? 'transparent' : colors.border }}>
        <Icon size={19} color={active ? colors.primary : colors.onSurfaceMuted} fill={active && (Icon === Star) ? colors.primary : 'transparent'} strokeWidth={1.8} />
      </View>
      <Text numberOfLines={1} style={{ fontFamily: fonts.manrope.semibold, fontSize: 10.5, color: colors.onSurfaceFaint }}>{label}</Text>
    </Pressable>
  );
}
