import { StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { GlassBar } from '@/components/layout/glass-bar';
import { Ticker } from '@/components/data-display/ticker';
import type { Strings } from '@/i18n/strings';
import type { Instrument } from '@/models/domain/instrument';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { fmtPct } from '@/utils/format';

const COLLAPSE = layout.collapseThreshold;

export function CollapsedHeader({
  t,
  avg,
  up,
  items,
  locale,
  insetsTop,
  mounted,
  scrollY,
}: {
  t: Strings;
  avg: number;
  up: boolean;
  items: Instrument[];
  locale: string;
  insetsTop: number;
  mounted: boolean;
  scrollY: SharedValue<number>;
}) {
  const colors = useThemeColors();
  // Title + pill fade in LATER than the mini-ticker (kept local; the ticker's earlier fade
  // lives on the parent's collapsed wrapper).
  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [COLLAPSE, COLLAPSE + 46], [0, 1], Extrapolation.CLAMP),
  }));
  return (
    <GlassBar solid style={{ paddingTop: insetsTop, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}>
      <View style={{ height: 30, justifyContent: 'center' }}>
        {mounted ? <Ticker items={items} locale={locale} compact /> : null}
      </View>
      <Animated.View style={titleStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingVertical: 9 }}>
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 17, color: colors.onSurface }}>{t.tWatchlist}</Text>
          <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9, backgroundColor: up ? colors.successContainer : colors.errorContainer }}>
            <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 12.5, color: up ? colors.success : colors.error, fontVariant: ['tabular-nums'] }}>
              {fmtPct(avg)}
            </Text>
          </View>
        </View>
      </Animated.View>
    </GlassBar>
  );
}
