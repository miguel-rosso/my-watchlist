import { LinearGradient } from 'expo-linear-gradient';
import { Image as ImageIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import type { Lang } from '@/i18n/strings';
import { NEWS } from '@/services/market/news';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Striped placeholder thumbnail: a 140deg tinted gradient + a faint 1px diagonal hatch (the
// prototype's repeating-linear-gradient) and a small image glyph bottom-right.
function NewsThumb({ tint }: { tint: string }) {
  return (
    <View style={{ width: 62, height: 62, borderRadius: 13, overflow: 'hidden' }}>
      <LinearGradient colors={[tint, '#0a0c10']} start={{ x: 0, y: 0 }} end={{ x: 0.82, y: 1 }} style={StyleSheet.absoluteFill} />
      <Svg width={62} height={62} style={StyleSheet.absoluteFill}>
        {Array.from({ length: 14 }).map((_, i) => (
          <Line key={i} x1={i * 10 - 40} y1={62} x2={i * 10 + 32} y2={0} stroke="rgba(255,255,255,0.07)" strokeWidth={1} />
        ))}
      </Svg>
      <View style={{ position: 'absolute', bottom: 5, right: 5 }}>
        <ImageIcon size={13} color="rgba(255,255,255,0.85)" strokeWidth={1.8} />
      </View>
    </View>
  );
}

export function NewsList({ title, count = 3, lang }: { title: string; count?: number; lang: Lang }) {
  const colors = useThemeColors();
  return (
    <View>
      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.72, color: colors.onSurfaceFaint, marginBottom: 2 }}>{title}</Text>
      {NEWS[lang].slice(0, count).map((n, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            gap: 13,
            alignItems: 'center',
            paddingVertical: 12,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.divider,
          }}
        >
          <NewsThumb tint={n.img} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 11.5, color: colors.primary }}>{n.src}</Text>
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 11.5, color: colors.onSurfaceFaint }}>·</Text>
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 11.5, color: colors.onSurfaceFaint }}>{n.time}</Text>
            </View>
            <Text numberOfLines={2} style={{ fontFamily: fonts.manrope.semibold, fontSize: 13.5, lineHeight: 17.82, color: colors.onSurface, marginTop: 4 }}>
              {n.title}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}
