import { Star } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import type { DecoratedInstrument } from '@/models/domain/instrument';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { fmtPct, fmtPrice, monogram } from '@/utils/format';
import { Avatar } from './avatar';
import { Odometer } from './odometer';
import { Sparkline } from './sparkline';
import { PressableScale } from './ui/pressable-scale';

// Shared row content: avatar · name/symbol · (sparkline) · odometer price + % · trailing.
// Reused by watchlist (inside SwipeRow), favorites and search (search hides the spark
// and swaps the trailing for an Add button). Press/swipe wrapping is the caller's job.
export function AssetRow({
  item,
  locale,
  showSparkline = true,
  trailing,
}: {
  item: DecoratedInstrument;
  locale: string;
  showSparkline?: boolean;
  trailing?: ReactNode;
}) {
  const colors = useThemeColors();
  const col = item.up ? colors.success : colors.error;
  // On a tick the price flashes green/red, then eases back to the text color (the
  // store clears `flash` after 750ms).
  const priceColor = item.flash ? (item.flash === 'up' ? colors.success : colors.error) : colors.onSurface;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
      <Avatar id={item.id} mono={monogram(item)} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.manrope.semibold, fontSize: 15, color: colors.onSurface }}>
          {item.name}
        </Text>
        <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.regular, fontSize: 12, letterSpacing: 0.24, color: colors.onSurfaceFaint }}>
          {item.symbol}
        </Text>
      </View>

      {showSparkline ? <Sparkline data={item.spark} color={col} /> : null}

      <View style={{ alignItems: 'flex-end', minWidth: 64 }}>
        <Odometer value={fmtPrice({ price: item.price, dp: item.dp }, locale)} color={priceColor} fontSize={14.5} weight="semibold" />
        <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 12, color: col, fontVariant: ['tabular-nums'] }}>
          {fmtPct(item.chg)}
        </Text>
      </View>

      {trailing}
    </View>
  );
}

// Gold star toggle (filled when active).
export function StarButton({ active, onPress }: { active: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <PressableScale onPress={onPress} scaleAmount={0.18} style={{ padding: 6 }} hitSlop={6}>
      <Star size={20} color={active ? colors.primary : colors.onSurfaceFaint} fill={active ? colors.primary : 'transparent'} strokeWidth={1.8} />
    </PressableScale>
  );
}
