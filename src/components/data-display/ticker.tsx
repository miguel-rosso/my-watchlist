import { Text, View } from 'react-native';

import type { Instrument } from '@/models/domain/instrument';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { changePct, fmtPct, fmtPrice, monogram } from '@/utils/format';
import { Marquee } from '@/components/data-display/marquee';

// The marquee ticker: symbol · price · % chips scrolling infinitely. Pinned at the top of the
// watchlist, it stays put across the expanded/collapsed header transition.
export function Ticker({ items, locale }: { items: Instrument[]; locale: string }) {
  const colors = useThemeColors();
  const fontSize = 11.5;
  return (
    <Marquee durationMs={38000}>
      {items.map((x) => {
        const chg = changePct(x);
        const col = chg >= 0 ? colors.success : colors.error;
        return (
          <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11 }}>
            <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize, color: colors.onSurfaceMuted }}>{monogram(x)}</Text>
            <Text style={{ fontFamily: fonts.grotesk.medium, fontSize, color: colors.onSurface, fontVariant: ['tabular-nums'] }}>
              {fmtPrice(x, locale)}
            </Text>
            <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize, color: col, fontVariant: ['tabular-nums'] }}>
              {fmtPct(chg)}
            </Text>
          </View>
        );
      })}
    </Marquee>
  );
}
