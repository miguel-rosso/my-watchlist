import { Star } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { DecoratedInstrument } from '@/models/domain/instrument';
import { useFlashDir } from '@/state/hooks/use-market';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { fmtPct, fmtPrice, monogram } from '@/utils/format';
import { Avatar } from './avatar';
import { Sparkline } from './sparkline';
import { PressableScale } from './ui/pressable-scale';

// Shared row content: avatar · name/symbol · (sparkline) · odometer price + % · trailing.
// Reused by watchlist (inside SwipeRow), favorites and search (search hides the spark
// and swaps the trailing for an Add button). Press/swipe wrapping is the caller's job.
// Flash lives per-row via `useFlashDir` (not in the VM's row derivation) so the 750ms
// flash and its clear only re-render THIS row, not the whole list. (No React.memo: the
// React Compiler already memoizes element output; the only volatile prop is `item`,
// which legitimately changes on a price tick.)
export function AssetRow({
  item,
  locale,
  showSparkline = true,
  trailing,
  onAvatarPress,
  priceSize = 14.5,
  chgSize = 12,
  flashPrice = true,
  priceMarginRight = 0,
  priceMinWidth = 60,
}: {
  item: DecoratedInstrument;
  locale: string;
  showSparkline?: boolean;
  trailing?: ReactNode;
  /** Tapping the avatar circle opens the quick-preview (peek). Nested inside the row's
   *  own press, RN responder negotiation lets the avatar win over the row tap. */
  onAvatarPress?: () => void;
  /** price / change font sizes differ per screen (favorites 14.5/12, search 14/11.5). */
  priceSize?: number;
  chgSize?: number;
  /** search rows show a static price (no green/red tick flash). */
  flashPrice?: boolean;
  priceMarginRight?: number;
  priceMinWidth?: number;
}) {
  const colors = useThemeColors();
  const flash = useFlashDir(item.id);
  const col = item.up ? colors.success : colors.error;
  // On a tick the price flashes green/red, then eases back to the text color (the
  // store clears `flash` after 750ms). Search rows opt out (static onSurface).
  const priceColor = flashPrice && flash ? (flash === 'up' ? colors.success : colors.error) : colors.onSurface;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
      {onAvatarPress ? (
        <Pressable onPress={onAvatarPress} hitSlop={6}>
          <Avatar id={item.id} mono={monogram(item)} />
        </Pressable>
      ) : (
        <Avatar id={item.id} mono={monogram(item)} />
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.manrope.semibold, fontSize: 15, color: colors.onSurface }}>
          {item.name}
        </Text>
        <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.regular, fontSize: 12, color: colors.onSurfaceFaint, marginTop: 2 }}>
          {item.symbol}
        </Text>
      </View>

      {showSparkline ? <Sparkline data={item.spark} color={col} /> : null}

      <View style={{ alignItems: 'flex-end', minWidth: priceMinWidth, marginRight: priceMarginRight }}>
        {/* Plain text price (not the rolling Odometer): the row repaints on every 5s
            tick, and ~70 Text nodes + 7 shared values per Odometer × all rows was a
            dominant cost. The flash color keeps the live up/down feel; the rolling
            digits are reserved for the focused detail price. */}
        <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: priceSize, color: priceColor, fontVariant: ['tabular-nums'] }}>
          {fmtPrice({ price: item.price, dp: item.dp }, locale)}
        </Text>
        <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: chgSize, color: col, fontVariant: ['tabular-nums'], marginTop: 2 }}>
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
    <PressableScale onPress={onPress} scaleAmount={0.18} style={{ padding: 5 }} hitSlop={6}>
      <Star size={19} color={active ? colors.primary : colors.onSurfaceFaint} fill={active ? colors.primary : 'transparent'} strokeWidth={1.5} />
    </PressableScale>
  );
}
