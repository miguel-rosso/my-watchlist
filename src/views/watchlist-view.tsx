import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import ReorderableList, {
  reorderItems,
  type ReorderableListReorderEvent,
} from 'react-native-reorderable-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassBar } from '@/components/layout/glass-bar';
import { HeaderGlow } from '@/components/decoration/glow-backdrop';
import { NewsList } from '@/components/data-display/news-list';
import { SummaryCard } from '@/components/data-display/summary-card';
import { Ticker } from '@/components/data-display/ticker';
import type { DecoratedInstrument } from '@/models/domain/instrument';
import { CHART_NEG, CHART_POS, layout } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';
import { useWatchlistViewModel } from '@/viewmodels/use-watchlist-view-model';
import { useReorderableListIntro } from '@/hooks/use-reorderable-list-intro';
import { CollapsedHeader } from './watchlist/collapsed-header';
import { GreetingBlock } from './watchlist/greeting-block';
import { SortRow, type SortKey } from './watchlist/sort-row';
import { WatchlistRow } from './watchlist/watchlist-row';
import { WatchlistEmpty, WatchlistError, WatchlistSkeleton } from './watchlist/watchlist-states';

export function WatchlistView() {
  const vm = useWatchlistViewModel();
  if (vm.status === 'idle' || vm.status === 'loading') return <WatchlistSkeleton />;
  if (vm.status === 'error') return <WatchlistError t={vm.t} onRetry={vm.retry} />;
  return <WatchlistReady vm={vm} />;
}

function WatchlistReady({ vm }: { vm: ReturnType<typeof useWatchlistViewModel> }) {
  const colors = useThemeColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scrollY.set(e.contentOffset.y));

  // "Custom" (manual) order mode, selected via the gold Custom pill — the only place
  // drag-to-reorder is available. Here swipe + tap are off and a grip handle is shown.
  const [reorderMode, setReorderMode] = useState(false);

  // Edit mode must not persist across screens: blur exits it so returning shows the normal
  // list. The manual ORDER lives in the store and is preserved — only the affordance resets.
  useFocusEffect(useCallback(() => () => setReorderMode(false), []));

  // List-level reorder pan, ENABLED ONLY in reorder mode: an always-on pan (or the drag-
  // starting long-press) could call setScrollEnabled(false) and never re-enable it, freezing
  // scroll. Gated, normal mode is a plain scroll list. Vertical-only / fails on horizontal so
  // it never competes with the row's horizontal swipe in reorder mode.
  const reorderPan = useMemo(
    () => Gesture.Pan().enabled(reorderMode).activeOffsetY([-12, 12]).failOffsetX([-18, 18]),
    [reorderMode],
  );

  const onReorder = ({ from, to }: ReorderableListReorderEvent) => {
    const next = reorderItems(vm.rows, from, to);
    vm.reorder(next.map((r) => r.id));
  };

  // Tapping the Custom pill enters/leaves manual order: entering marks it manual (sort =
  // null) and turns drag on; tapping again turns drag off (order stays custom).
  const onCustom = () => {
    selectHaptic();
    if (vm.sort !== null) vm.reorder(vm.rows.map((r) => r.id));
    setReorderMode((v) => !v);
  };
  // Picking a sort field always exits Custom/drag mode.
  const handleSort = (k: SortKey) => {
    setReorderMode(false);
    vm.setSort(k);
  };

  // The ticker is a permanently PINNED bar (see render): it sits at the exact same spot in both
  // the expanded and collapsed header, so instead of swapping two copies we keep ONE that never
  // moves and just collapse the header around it. The collapsed title/pill bar slides in below
  // it; the greeting cross-fades out underneath. So the ticker is never gone — it's always there.
  const collapsedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [16, 48], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrollY.get(), [16, 48], [-14, 0], Extrapolation.CLAMP) }],
  }));
  const greetingStyle = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [0, 64], [1, 0], Extrapolation.CLAMP) }));

  const sentiment = vm.summary.up ? CHART_POS : CHART_NEG;
  const { entering } = useReorderableListIntro();

  // Greeting + summary + sort scroll away as one block in the 22px gutter. The ticker is NOT here
  // — it's pinned separately (see render) so it never scrolls off; the content just clears it.
  const header = (
    <View style={{ paddingHorizontal: 22 }}>
      <Animated.View style={greetingStyle}>
        <GreetingBlock t={vm.t} locale={vm.locale} theme={vm.theme} onToggleTheme={vm.toggleTheme} onProfile={() => router.push('/profile')} />
      </Animated.View>
      <SummaryCard
        avg={vm.summary.avg}
        gainers={vm.summary.gainers}
        decliners={vm.summary.decliners}
        n={vm.summary.n}
        up={vm.summary.up}
        live={vm.conn === 'live'}
        t={vm.t}
      />
      <SortRow sort={vm.sort} sortDir={vm.sortDir} t={vm.t} onSort={handleSort} reorderMode={reorderMode} onCustom={onCustom} />
      <View style={{ height: 6 }} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* overflow:hidden clips the breathing glow so it never bleeds above the ticker into the
          status-bar strip — from the ticker up the header reads as one opaque colour. */}
      <View style={{ position: 'absolute', top: insets.top + 30, left: 0, right: 0, height: 280, overflow: 'hidden' }} pointerEvents="none">
        <HeaderGlow color={sentiment} />
      </View>

      <ReorderableList
        data={vm.rows}
        keyExtractor={(row: DecoratedInstrument) => row.id}
        onReorder={onReorder}
        onScroll={onScroll}
        panGesture={reorderPan}
        dragEnabled={reorderMode}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 30, paddingBottom: layout.listBottomPad }}
        initialNumToRender={8}
        maxToRenderPerBatch={6}
        windowSize={5}
        // The lifted (dragged) row gets a soft drop shadow on top of the default scale.
        cellAnimations={{ shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 12 }}
        ListHeaderComponent={header}
        ListFooterComponent={
          <View style={{ paddingHorizontal: 22, marginTop: 28 }}>
            <NewsList title={vm.t.marketNews} count={3} lang={vm.lang} />
          </View>
        }
        ListEmptyComponent={
          <View style={{ paddingHorizontal: 22 }}>
            <WatchlistEmpty t={vm.t} onBrowse={() => router.push('/search')} />
          </View>
        }
        renderItem={({ item: row, index: i }: { item: DecoratedInstrument; index: number }) => (
          <Animated.View entering={entering(i)}>
            <WatchlistRow
              row={row}
              locale={vm.locale}
              reorderMode={reorderMode}
              onOpen={() => router.push({ pathname: '/detail', params: { id: row.id } })}
              onPeek={() => {
                selectHaptic();
                vm.openPeek(row.id);
              }}
              onFavorite={() => vm.toggleFav(row.id)}
              onRemove={() => vm.removeWatch(row.id)}
            />
          </Animated.View>
        )}
        refreshControl={
          <RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.primary} colors={[colors.primary]} progressViewOffset={insets.top + 30} />
        }
      />

      {/* Collapsed title/pill bar — slides in directly below the pinned ticker as the greeting fades */}
      <Animated.View style={[{ position: 'absolute', top: insets.top + 30, left: 0, right: 0 }, collapsedStyle]} pointerEvents="none">
        <CollapsedHeader t={vm.t} avg={vm.summary.avg} up={vm.summary.up} scrollY={scrollY} />
      </Animated.View>

      {/* Pinned ticker — ONE permanent copy at the top, identical expanded or collapsed, so it
          never scrolls away or cross-fades. Rendered last to stay above the list and title bar. */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }} pointerEvents="none">
        <GlassBar solid style={{ paddingTop: insets.top, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}>
          <View style={{ height: 30, justifyContent: 'center' }}>
            <Ticker items={vm.rows} locale={vm.locale} />
          </View>
        </GlassBar>
      </View>
    </View>
  );
}
