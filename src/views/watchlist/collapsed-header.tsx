import { StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { GlassBar } from '@/components/layout/glass-bar';
import type { Strings } from '@/i18n/strings';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { fmtPct } from '@/utils/format';

const COLLAPSE = layout.collapseThreshold;

// The collapsed title + avg pill, shown as a solid bar that slides in just below the pinned
// ticker once the greeting has faded. The ticker itself is NOT here — it lives as a permanent
// pinned bar in the parent, so the collapsed state reuses that same one rather than a copy.
export function CollapsedHeader({
  t,
  avg,
  up,
  scrollY,
}: {
  t: Strings;
  avg: number;
  up: boolean;
  scrollY: SharedValue<number>;
}) {
  const colors = useThemeColors();
  // Title + pill fade in LATER than the bar itself (which fades via the parent's collapsed
  // wrapper), so the chrome settles before the text lands.
  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [COLLAPSE, COLLAPSE + 46], [0, 1], Extrapolation.CLAMP),
  }));
  return (
    <GlassBar solid style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}>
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
