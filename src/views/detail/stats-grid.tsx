import { Text, View } from 'react-native';

import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

export function StatsGrid({ stats }: { stats: { l: string; v: string }[] }) {
  const colors = useThemeColors();
  return (
    <View style={{ marginTop: 22, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.surface }}>
      {stats.map((s, i) => (
        <View
          key={i}
          style={{
            width: '50%',
            paddingVertical: 14,
            paddingHorizontal: 16,
            borderColor: colors.border,
            borderRightWidth: i % 2 === 0 ? 1 : 0,
            borderBottomWidth: i < stats.length - 2 ? 1 : 0,
          }}
        >
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 11.5, color: colors.onSurfaceFaint }}>{s.l}</Text>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 15, color: colors.onSurface, marginTop: 4, fontVariant: ['tabular-nums'] }}>{s.v}</Text>
        </View>
      ))}
    </View>
  );
}
