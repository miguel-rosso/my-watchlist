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

  // Collapsed mini-ticker is PRE-MOUNTED (vs lazy near the collapse point): the lazy mount
  // fired on frame 1-2 of a drag from the top, building a doubled ~108-Text marquee + its
  // hardware texture in one frame — a hitch Android can't absorb but iOS can. Pre-mounting
  // moves it to screen mount (behind the splash); at rest the wrapper is opacity 0, no cost.

  // Collapsed bar fades in in TWO stages so the ticker never gaps out: mini-ticker EARLY (as
  // the in-flow ticker scrolls off), title + pill LATER (once the greeting has faded).
  const collapsedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [16, 48], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrollY.get(), [16, 48], [-14, 0], Extrapolation.CLAMP) }],
  }));
  const greetingStyle = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [0, 64], [1, 0], Extrapolation.CLAMP) }));

  const sentiment = vm.summary.up ? CHART_POS : CHART_NEG;
  const { entering } = useReorderableListIntro();

  // In-flow ticker + greeting + summary + sort scroll away as one header block; the full-bleed
  // ticker keeps its edge-to-edge GlassBar, the rest sits in the 22px gutter.
  const header = (
    <View>
      <GlassBar solid style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}>
        <View style={{ height: 30, justifyContent: 'center' }}>
          <Ticker items={vm.instruments} locale={vm.locale} />
        </View>
      </GlassBar>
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
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: layout.listBottomPad }}
        initialNumToRender={8}
        maxToRenderPerBatch={6}
        windowSize={5}
        // The lifted (dragged) row gets a soft drop shadow on top of the default scale.
        cellAnimations={{ shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 12 }}
        ListHeaderComponent={header}
        ListFooterComponent={
          <View style={{ paddingHorizontal: 22, marginTop: 28 }}>
            <NewsList title={vm.t.marketNews} count={3} />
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

      {/* Collapsed header — its mini ticker fades in early, its title/pill later */}
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0 }, collapsedStyle]} pointerEvents="none">
        <CollapsedHeader
          t={vm.t}
          avg={vm.summary.avg}
          up={vm.summary.up}
          items={vm.instruments}
          locale={vm.locale}
          insetsTop={insets.top}
          mounted
          scrollY={scrollY}
        />
      </Animated.View>
    </View>
  );
}
