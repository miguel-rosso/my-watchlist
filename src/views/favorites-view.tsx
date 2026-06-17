import { useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import Animated, { FadeInDown } from 'react-native-reanimated';
import ReorderableList, {
  reorderItems,
  useReorderableDrag,
  type ReorderableListReorderEvent,
} from 'react-native-reorderable-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetRow } from '@/components/data-display/asset-row';
import { PressableScale } from '@/components/ui/pressable-scale';
import { StarButton } from '@/components/ui/star-button';
import type { Strings } from '@/i18n/strings';
import { interp } from '@/i18n/strings';
import type { DecoratedInstrument } from '@/models/domain/instrument';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';
import { useFavoritesViewModel } from '@/viewmodels/use-favorites-view-model';

// Favorites: same row layout as the watchlist but no swipe. Tap → detail, long-press →
// pick up and drag to reorder (launcher-style), tapping the avatar → quick preview, the
// gold star removes it. Reorderable + virtualized.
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

  // Vertical-only drag pan (there is no horizontal swipe here, but this keeps the reorder
  // gesture intent unambiguous and consistent with the watchlist).
  const reorderPan = useMemo(() => Gesture.Pan().activeOffsetY([-12, 12]), []);

  const onReorder = ({ from, to }: ReorderableListReorderEvent) => {
    const next = reorderItems(vm.rows, from, to);
    vm.reorder(next.map((r) => r.id));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ReorderableList
        data={vm.rows}
        keyExtractor={(row: DecoratedInstrument) => row.id}
        onReorder={onReorder}
        panGesture={reorderPan}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, paddingBottom: layout.listBottomPad }}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={5}
        cellAnimations={{ shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 12 }}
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
            <FavoriteRow
              row={row}
              locale={vm.locale}
              onOpen={() => router.push({ pathname: '/detail', params: { id: row.id } })}
              onPeek={() => {
                selectHaptic();
                vm.openPeek(row.id);
              }}
              onRemove={() => vm.toggleFav(row.id)}
            />
          </Animated.View>
        )}
      />
    </View>
  );
}

function FavoriteRow({
  row,
  locale,
  onOpen,
  onPeek,
  onRemove,
}: {
  row: DecoratedInstrument;
  locale: string;
  onOpen: () => void;
  onPeek: () => void;
  onRemove: () => void;
}) {
  const colors = useThemeColors();
  const drag = useReorderableDrag();
  return (
    <PressableScale
      onPress={onOpen}
      onLongPress={() => {
        selectHaptic();
        drag();
      }}
      delayLongPress={300}
      scaleAmount={0.015}
      style={{ paddingVertical: 13, paddingHorizontal: 2, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}
    >
      <AssetRow
        item={row}
        locale={locale}
        onAvatarPress={onPeek}
        trailing={
          <StarButton
            active
            onPress={() => {
              selectHaptic();
              onRemove();
            }}
          />
        }
      />
    </PressableScale>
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
