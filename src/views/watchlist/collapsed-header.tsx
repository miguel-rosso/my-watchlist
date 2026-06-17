import { StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { GlassBar } from '@/components/layout/glass-bar';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { fmtPct } from '@/utils/format';

const COLLAPSE = layout.collapseThreshold;

// Slides in just below the pinned ticker once the greeting has faded, surfacing the day's average move
// while the summary card is scrolled away. The "Watchlist" title now lives in the persistent AppHeader,
// so this bar only carries the avg pill. The ticker itself lives as a permanent pinned bar in the
// parent, so the collapsed state reuses that one rather than a copy.
export function CollapsedHeader({
  avg,
  up,
  scrollY,
}: {
  avg: number;
  up: boolean;
  scrollY: SharedValue<number>;
}) {
  const colors = useThemeColors();
  // The pill fades in LATER than the bar itself (which fades via the parent's collapsed wrapper), so
  // the chrome settles before the value lands.
  const pillStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [COLLAPSE, COLLAPSE + 46], [0, 1], Extrapolation.CLAMP),
  }));
  return (
    <GlassBar solid style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}>
      <Animated.View style={pillStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 9 }}>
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
