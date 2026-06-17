import { Text, View } from 'react-native';

import type { Instrument } from '@/models/domain/instrument';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { changePct, fmtPct, fmtPrice, monogram } from '@/utils/format';
import { Marquee } from '@/components/data-display/marquee';

// The marquee ticker: symbol · price · % chips scrolling infinitely. Used in the ticker bar and
// (compact) in the collapsed header.
export function Ticker({ items, locale, compact = false }: { items: Instrument[]; locale: string; compact?: boolean }) {
  const colors = useThemeColors();
  const fontSize = compact ? 10.5 : 11.5;
  return (
    <Marquee durationMs={compact ? 30000 : 38000}>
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
