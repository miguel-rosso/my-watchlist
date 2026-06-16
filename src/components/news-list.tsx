import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { NEWS } from '@/services/market/instruments-seed';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Striped placeholder thumbnail: a tinted gradient + a diagonal hatch (the prototype's
// repeating-linear-gradient), recreated with SVG lines.
function NewsThumb({ tint }: { tint: string }) {
  return (
    <View style={{ width: 62, height: 62, borderRadius: 13, overflow: 'hidden' }}>
      <LinearGradient colors={[tint, '#0c0e12']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Svg width={62} height={62} style={StyleSheet.absoluteFill}>
        {Array.from({ length: 9 }).map((_, i) => (
          <Line key={i} x1={i * 12 - 30} y1={62} x2={i * 12 + 22} y2={0} stroke="rgba(255,255,255,0.06)" strokeWidth={6} />
        ))}
      </Svg>
    </View>
  );
}

export function NewsList({ title, count = 3 }: { title: string; count?: number }) {
  const colors = useThemeColors();
  return (
    <View style={{ gap: 14 }}>
      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.72, color: colors.onSurfaceMuted }}>{title}</Text>
      {NEWS.slice(0, count).map((n, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <NewsThumb tint={n.img} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 11.5, color: colors.onSurfaceFaint }}>
              {n.src} · {n.time}
            </Text>
            <Text numberOfLines={2} style={{ fontFamily: fonts.manrope.semibold, fontSize: 14, lineHeight: 19, color: colors.onSurface }}>
              {n.title}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}
