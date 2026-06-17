import { Text, View } from 'react-native';

import { Avatar } from '@/components/data-display/avatar';
import { Odometer } from '@/components/data-display/odometer';
import type { Instrument } from '@/models/domain/instrument';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { fmtNum, fmtPct, monogram } from '@/utils/format';

type DetailHeroProps = {
  instrument: Instrument;
  categoryLabel: string;
  openLabel: string;
  locale: string;
  displayPrice: number;
  priceColor: string;
  up: boolean;
  displayPct: number;
};

// Hero block: avatar + name + category/open label + count-up/scrub Odometer price + change pill.
export function DetailHero({ instrument, categoryLabel, openLabel, locale, displayPrice, priceColor, up, displayPct }: DetailHeroProps) {
  const colors = useThemeColors();
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, marginTop: 20 }}>
        <Avatar id={instrument.id} mono={monogram(instrument)} size={52} elevated logoUrl={instrument.logoUrl} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.bold, fontSize: 19, color: colors.onSurface }}>
            {instrument.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3 }}>
            <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.onSurfaceFaint }}>
              {categoryLabel}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.success }} />
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 11, color: colors.success }}>{openLabel}</Text>
            </View>
            {/* Market-cap rank — the #1 crypto-native signal. Hidden for unranked coins (API null → 0). */}
            {instrument.marketCapRank > 0 ? (
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 11, letterSpacing: 0.4, color: colors.onSurfaceFaint }}>
                {`#${instrument.marketCapRank}`}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* big price + change pill share one baseline row (align flex-end) */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 18 }}>
        <Odometer
          value={fmtNum(displayPrice, instrument.dp, locale)}
          color={priceColor}
          fontSize={40}
          weight="bold"
          lineHeight={40}
          letterSpacing={-0.8}
        />
        <View style={{ marginBottom: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9, backgroundColor: up ? colors.successContainer : colors.errorContainer }}>
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 13, color: up ? colors.success : colors.error, fontVariant: ['tabular-nums'] }}>
            {fmtPct(displayPct)}
          </Text>
        </View>
      </View>
    </>
  );
}
