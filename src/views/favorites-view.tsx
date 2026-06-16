import { useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetRow, StarButton } from '@/components/asset-row';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Strings } from '@/i18n/strings';
import { interp } from '@/i18n/strings';
import type { DecoratedInstrument } from '@/models/domain/instrument';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';
import { useFavoritesViewModel } from '@/viewmodels/use-favorites-view-model';

// Favorites: same row layout as the watchlist but no swipe. Tap → detail, long-press
// → peek, tapping the gold star removes it. Virtualized so only visible rows mount/
// re-render on a market tick.
export function FavoritesView() {
  const vm = useFavoritesViewModel();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Same first-mount gate as the watchlist: keep the staggered entrance but don't
  // re-fire it as virtualized rows scroll into view.
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setIntroDone(true), 720);
    return () => clearTimeout(id);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <FlatList
        data={vm.rows}
        keyExtractor={(row: DecoratedInstrument) => row.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, paddingBottom: layout.listBottomPad }}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        ListHeaderComponent={
          <View>
            <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, letterSpacing: -0.36, color: colors.onSurface }}>{vm.t.favorites}</Text>
            <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 13, color: colors.onSurfaceFaint, marginTop: 2 }}>
              {interp(vm.t.pinned, vm.rows.length)}
            </Text>
            <View style={{ height: 10 }} />
          </View>
        }
        ListEmptyComponent={<FavoritesEmpty t={vm.t} />}
        renderItem={({ item: row, index: i }: { item: DecoratedInstrument; index: number }) => (
          <Animated.View entering={!introDone && i < 14 ? FadeInDown.duration(480).delay(i * 40) : undefined}>
            <PressableScale
              onPress={() => router.push({ pathname: '/detail', params: { id: row.id } })}
              onLongPress={() => {
                selectHaptic();
                vm.openPeek(row.id);
              }}
              delayLongPress={420}
              scaleAmount={0.015}
              style={{ paddingVertical: 13, paddingHorizontal: 2, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}
            >
              <AssetRow
                item={row}
                locale={vm.locale}
                trailing={
                  <StarButton
                    active
                    onPress={() => {
                      selectHaptic();
                      vm.toggleFav(row.id);
                    }}
                  />
                }
              />
            </PressableScale>
          </Animated.View>
        )}
      />
    </View>
  );
}

function FavoritesEmpty({ t }: { t: Strings }) {
  const colors = useThemeColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 70, paddingHorizontal: 24, gap: 14 }}>
      <Star size={48} color={colors.onSurfaceFaint} strokeWidth={1.3} />
      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 17, color: colors.onSurface }}>{t.favEmptyT}</Text>
      <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 13.5, color: colors.onSurfaceMuted, textAlign: 'center', maxWidth: 230 }}>
        {t.favEmptyS}
      </Text>
    </View>
  );
}
