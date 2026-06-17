import { StyleSheet, Text, View } from 'react-native';

import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import type { HeatTile } from '@/utils/instrument-display';
import { PressableScale } from '@/components/ui/pressable-scale';

// Search → map view. CSS grid → flex-wrap: a 4-col model where the top-2 movers span 2 columns.
// tile = (W - 3*gap)/4; spanned tile = 2*tile + gap. Tiles tint green/red by magnitude; mono + %.
export function Heatmap({
  tiles,
  containerWidth,
  gap = 7,
  rowHeight = 74,
  onOpen,
}: {
  tiles: HeatTile[];
  containerWidth: number;
  gap?: number;
  rowHeight?: number;
  onOpen: (id: string) => void;
}) {
  const colors = useThemeColors();
  const unit = (containerWidth - gap * 3) / 4;
  const widthFor = (span: number) => (span === 2 ? unit * 2 + gap : unit);

  return (
    <View style={[styles.wrap, { gap }]}>
      {tiles.map((t) => (
        <PressableScale
          key={t.id}
          onPress={() => onOpen(t.id)}
          style={[styles.tile, { width: widthFor(t.span), height: rowHeight, backgroundColor: t.bg }]}
        >
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 14, letterSpacing: 0.14, color: t.fg }}>{t.mono}</Text>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 12, color: t.sub ?? colors.onSurfaceMuted, fontVariant: ['tabular-nums'] }}>
            {t.chgFmt}
          </Text>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  // borderWidth here fakes the prototype's box-shadow:inset 0 0 0 1px rgba(255,255,255,.05).
  tile: { borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 3, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
});
