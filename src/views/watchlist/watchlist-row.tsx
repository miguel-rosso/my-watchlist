import { GripVertical } from 'lucide-react-native';
import { View } from 'react-native';
import { useReorderableDrag } from 'react-native-reorderable-list';

import { AssetRow } from '@/components/data-display/asset-row';
import { SwipeRow } from '@/components/data-display/swipe-row';
import { StarButton } from '@/components/ui/star-button';
import type { DecoratedInstrument } from '@/models/domain/instrument';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';

// One watchlist row. Inside ReorderableList's renderItem so it can read the per-cell drag
// handle via useReorderableDrag. Normal: swipe + tap + avatar-peek + star. Reorder mode:
// swipe/tap off, grip handle shown, long-press (or grip) picks it up.
export function WatchlistRow({
  row,
  locale,
  reorderMode,
  onOpen,
  onPeek,
  onFavorite,
  onRemove,
}: {
  row: DecoratedInstrument;
  locale: string;
  reorderMode: boolean;
  onOpen: () => void;
  onPeek: () => void;
  onFavorite: () => void;
  onRemove: () => void;
}) {
  const colors = useThemeColors();
  const drag = useReorderableDrag();

  if (reorderMode) {
    return (
      <View style={{ paddingHorizontal: 22 }}>
        <SwipeRow
          onTap={onOpen}
          onFavorite={onFavorite}
          onRemove={onRemove}
          onLongPress={() => {
            selectHaptic();
            drag();
          }}
          swipeEnabled={false}
          tapEnabled={false}
          longPressMs={140}
        >
          <AssetRow
            item={row}
            locale={locale}
            trailing={
              <View style={{ padding: 6 }}>
                <GripVertical size={20} color={colors.onSurfaceFaint} strokeWidth={1.8} />
              </View>
            }
          />
        </SwipeRow>
      </View>
    );
  }

  // Normal mode: NO long-press drag (reorder is only reachable via the Custom pill).
  return (
    <View style={{ paddingHorizontal: 22 }}>
      <SwipeRow onTap={onOpen} onFavorite={onFavorite} onRemove={onRemove} isFavorite={row.isFav}>
        <AssetRow
          item={row}
          locale={locale}
          onAvatarPress={onPeek}
          trailing={
            <StarButton
              active={row.isFav}
              onPress={() => {
                selectHaptic();
                onFavorite();
              }}
            />
          }
        />
      </SwipeRow>
    </View>
  );
}
