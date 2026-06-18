import { Image, StyleSheet, Text, View } from 'react-native';

import type { NewsItem } from '@/data/news';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// News thumbnail: the article image, with the per-asset brand tint as the backing colour so the cell
// reads cleanly while the remote image loads (or if it fails).
function NewsThumb({ tint, uri }: { tint: string; uri: string }) {
  return (
    <Image
      source={{ uri }}
      style={{ width: 62, height: 62, borderRadius: 13, backgroundColor: tint }}
      resizeMode="cover"
    />
  );
}

// Pure presentation: receives the already-resolved (per-language) news items from the ViewModel; it does
// not reach into any data/service module itself. `count` caps how many of the passed items to render.
export function NewsList({ title, count = 3, items }: { title: string; count?: number; items: NewsItem[] }) {
  const colors = useThemeColors();
  return (
    <View>
      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.72, color: colors.onSurfaceFaint, marginBottom: 2 }}>{title}</Text>
      {items.slice(0, count).map((n, i) => (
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
          <NewsThumb tint={n.img} uri={n.image} />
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
