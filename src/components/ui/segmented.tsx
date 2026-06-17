import { StyleSheet, Text, View } from 'react-native';

import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { PressableScale } from '@/components/ui/pressable-scale';

// Pill / range controls used across the app (sort, category filter, chart range,
// list/map and line/candle toggles). Two flavors:
//   "pill"  — outlined chip that fills (surface-container) when active
//   "range" — solid gold fill on the active segment
type Opt = { key: string; label: string };

export function Segmented({
  options,
  value,
  onChange,
  variant = 'pill',
}: {
  options: Opt[];
  value: string;
  onChange: (k: string) => void;
  variant?: 'pill' | 'range' | 'category';
}) {
  const colors = useThemeColors();
  return (
    <View style={[styles.row, variant === 'range' && { gap: 7 }]}>
      {options.map((o) => {
        const active = o.key === value;
        if (variant === 'category') {
          // Search filter pills: active = gold fill, inactive = surface with a visible border.
          return (
            <PressableScale
              key={o.key}
              onPress={() => onChange(o.key)}
              style={[styles.pill, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }]}
            >
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: active ? colors.onPrimary : colors.onSurfaceMuted }}>
                {o.label}
              </Text>
            </PressableScale>
          );
        }
        if (variant === 'range') {
          return (
            <PressableScale
              key={o.key}
              onPress={() => onChange(o.key)}
              style={[styles.range, { backgroundColor: active ? colors.primary : colors.surface }]}
            >
              <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 13, color: active ? colors.onPrimary : colors.onSurfaceMuted }}>
                {o.label}
              </Text>
            </PressableScale>
          );
        }
        return (
          <PressableScale
            key={o.key}
            onPress={() => onChange(o.key)}
            style={[
              styles.pill,
              { backgroundColor: active ? colors.surfaceContainer : 'transparent', borderColor: active ? colors.border : 'transparent' },
            ]}
          >
            <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: active ? colors.onSurface : colors.onSurfaceFaint }}>
              {o.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  pill: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1 },
  range: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
});
