import { useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetRow, StarButton } from '@/components/asset-row';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Strings } from '@/i18n/strings';
import { interp } from '@/i18n/strings';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';
import { useFavoritesViewModel } from '@/viewmodels/use-favorites-view-model';

// Favorites: same row layout as the watchlist but no swipe. Tap → detail, long-press
// → peek, tapping the gold star removes it.
export function FavoritesView() {
  const vm = useFavoritesViewModel();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: layout.listBottomPad }}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, letterSpacing: -0.36, color: colors.onSurface }}>{vm.t.favorites}</Text>
        <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 13, color: colors.onSurfaceFaint, marginTop: 4 }}>
          {interp(vm.t.pinned, vm.rows.length)}
        </Text>

        <View style={{ marginTop: 16 }}>
          {vm.rows.length === 0 ? (
            <FavoritesEmpty t={vm.t} />
          ) : (
            vm.rows.map((row, i) => (
              <Animated.View key={row.id} entering={FadeInDown.duration(480).delay(Math.min(i, 14) * 40)}>
                <PressableScale
                  onPress={() => router.push({ pathname: '/detail', params: { id: row.id } })}
                  onLongPress={() => {
                    selectHaptic();
                    vm.openPeek(row.id);
                  }}
                  delayLongPress={420}
                  scaleAmount={0.015}
                  style={{ paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}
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
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function FavoritesEmpty({ t }: { t: Strings }) {
  const colors = useThemeColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 70, gap: 10 }}>
      <Star size={34} color={colors.onSurfaceDim} strokeWidth={1.6} />
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 17, color: colors.onSurface, marginTop: 4 }}>{t.favEmptyT}</Text>
      <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 13.5, color: colors.onSurfaceFaint, textAlign: 'center', maxWidth: 260 }}>
        {t.favEmptyS}
      </Text>
    </View>
  );
}
