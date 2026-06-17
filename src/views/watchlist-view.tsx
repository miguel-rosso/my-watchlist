import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronDown, Compass, GripVertical, Moon, Sun } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import ReorderableList, {
  reorderItems,
  useReorderableDrag,
  type ReorderableListReorderEvent,
} from 'react-native-reorderable-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetRow } from '@/components/data-display/asset-row';
import { StarButton } from '@/components/ui/star-button';
import { GlassBar } from '@/components/layout/glass-bar';
import { HeaderGlow } from '@/components/decoration/glow-backdrop';
import { NewsList } from '@/components/data-display/news-list';
import { ProfileAvatar } from '@/components/data-display/profile-avatar';
import { Skeleton } from '@/components/feedback/skeleton';
import { SummaryCard } from '@/components/data-display/summary-card';
import { SwipeRow } from '@/components/data-display/swipe-row';
import { Ticker } from '@/components/data-display/ticker';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Strings } from '@/i18n/strings';
import type { DecoratedInstrument, Instrument } from '@/models/domain/instrument';
import { layout, fonts, radius } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';
import { dateLine, fmtPct, greetingKey } from '@/utils/format';
import { useWatchlistViewModel } from '@/viewmodels/use-watchlist-view-model';

const COLLAPSE = layout.collapseThreshold;
type SortKey = 'change' | 'price' | 'name';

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

  // "Custom" (manual) order mode. Drag-to-reorder is ONLY available here — selected via
  // the gold Custom pill. In this mode swipe + tap are off and a grip handle is shown.
  const [reorderMode, setReorderMode] = useState(false);

  // The EDIT mode must never persist across screens: leaving the tab (blur) always exits
  // it, so returning shows the normal list (the manual ORDER itself lives in the store and
  // is preserved — only the live drag/edit affordance is reset).
  useFocusEffect(useCallback(() => () => setReorderMode(false), []));

  // The library drives reordering with a list-level pan. It is ENABLED ONLY in reorder
  // mode: in normal mode an always-on reorder pan (and the long-press that started a drag)
  // could call setScrollEnabled(false) and never re-enable it, freezing the scroll. Gating
  // it means normal mode is a plain scroll list. The pan is vertical-only / fails on
  // horizontal so it never competes with the row's horizontal swipe while in reorder mode.
  const reorderPan = useMemo(
    () => Gesture.Pan().enabled(reorderMode).activeOffsetY([-12, 12]).failOffsetX([-18, 18]),
    [reorderMode],
  );

  const onReorder = ({ from, to }: ReorderableListReorderEvent) => {
    const next = reorderItems(vm.rows, from, to);
    vm.reorder(next.map((r) => r.id));
  };

  // Tapping the Custom pill enters/leaves manual order: entering marks the order manual
  // (sort = null) and turns drag on; tapping again turns drag off (order stays custom).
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

  // The collapsed header's mini-ticker is PRE-MOUNTED (it used to mount lazily near the
  // collapse point). That lazy mount fired on frame 1-2 of a drag FROM THE TOP — creating
  // a doubled ~108-Text marquee + allocating its hardware texture on a single frame, a
  // cost Android can't absorb but iOS can (the "first-frame scroll-start" hitch). Pre-
  // mounting moves that one-time work to screen mount (behind the splash); at rest the
  // collapsed wrapper is opacity 0, so there's no visual or scroll cost.

  // The collapsed bar fades in in TWO stages so there is no gap where the ticker vanishes:
  // its mini-ticker comes in EARLY (right as the in-flow ticker scrolls off), the title +
  // pill come in LATER (once the greeting has faded), matching the prototype's collapse.
  const collapsedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [16, 48], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrollY.get(), [16, 48], [-14, 0], Extrapolation.CLAMP) }],
  }));
  const greetingStyle = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [0, 64], [1, 0], Extrapolation.CLAMP) }));

  const sentiment = vm.summary.up ? '#3ecf8e' : '#f0616d';

  // Gate the staggered entrance to the initial mount only (rows mount lazily on scroll).
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setIntroDone(true), 720);
    return () => clearTimeout(id);
  }, []);

  // In-flow ticker + greeting + summary + sort scroll away as one header block; the
  // full-bleed ticker keeps its edge-to-edge GlassBar, the rest sits in the 22px gutter.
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
      {/* overflow:hidden clips the breathing glow so it can never bleed ABOVE the ticker
          into the status-bar strip — from the ticker up the header reads as one opaque
          colour (the prototype keeps the glow strictly behind the greeting/summary). */}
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
          <Animated.View entering={!introDone && i < 14 ? FadeInDown.duration(480).delay(i * 40) : undefined}>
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

// One watchlist row. Lives inside the ReorderableList's renderItem so it can read the
// per-cell drag handle via useReorderableDrag. Normal: swipe + tap + avatar-peek + star.
// Reorder mode: swipe/tap off, a grip handle shown, long-press (or grip) picks it up.
function WatchlistRow({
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
      <SwipeRow onTap={onOpen} onFavorite={onFavorite} onRemove={onRemove}>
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

function GreetingBlock({
  t,
  locale,
  theme,
  onToggleTheme,
  onProfile,
}: {
  t: Strings;
  locale: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onProfile: () => void;
}) {
  const colors = useThemeColors();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 14, marginBottom: 4 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 13, color: colors.onSurfaceFaint, textTransform: 'capitalize' }}>
          {dateLine(locale)}
        </Text>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, letterSpacing: -0.36, color: colors.onSurface, marginTop: 4 }}>
          {t[greetingKey()]}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <PressableScale
          onPress={onToggleTheme}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {theme === 'dark' ? (
            <Sun size={19} color={colors.onSurfaceMuted} strokeWidth={1.8} />
          ) : (
            <Moon size={19} color={colors.onSurfaceMuted} strokeWidth={1.8} />
          )}
        </PressableScale>
        <PressableScale onPress={onProfile}>
          <ProfileAvatar size={40} />
        </PressableScale>
      </View>
    </View>
  );
}

function SortRow({
  sort,
  sortDir,
  t,
  onSort,
  reorderMode,
  onCustom,
}: {
  sort: SortKey | null;
  sortDir: 'asc' | 'desc';
  t: Strings;
  onSort: (k: SortKey) => void;
  reorderMode: boolean;
  onCustom: () => void;
}) {
  const colors = useThemeColors();
  const opts: { key: SortKey; label: string }[] = [
    { key: 'change', label: t.sChange },
    { key: 'price', label: t.sPrice },
    { key: 'name', label: t.sName },
  ];
  return (
    <View style={{ marginTop: 18 }}>
      {/* Horizontal scroll so the pills never overflow on narrow screens. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center', paddingRight: 6 }}>
        {/* Custom has 3 tiers: editing (just pressed) = full gold; selected-not-editing
            (after Done, still the manual-order "tab") = subtle, like the other active pills
            but gold-accented; unselected = neutral like the rest. */}
        <CustomPill label={t.custom} selected={sort === null} editing={reorderMode} onPress={onCustom} />
        {opts.map((o) => {
          const active = sort === o.key;
          return (
            <PressableScale
              key={o.key}
              onPress={() => onSort(o.key)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingVertical: 7,
                paddingHorizontal: 12,
                borderRadius: 10,
                backgroundColor: active ? colors.surfaceContainer : 'transparent',
                borderWidth: 1,
                borderColor: active ? colors.border : 'transparent',
              }}
            >
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: active ? colors.onSurface : colors.onSurfaceFaint }}>
                {o.label}
              </Text>
              {active ? <SortChevron dir={sortDir} color={colors.onSurface} /> : null}
            </PressableScale>
          );
        })}
      </ScrollView>

      {/* While editing: the drag hint + an explicit "Done" button so finishing is obvious
          (the gold Custom pill also toggles off, but Done makes the exit discoverable). */}
      {reorderMode ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 10, paddingHorizontal: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
            <GripVertical size={13} color={colors.primary} strokeWidth={2} />
            <Text numberOfLines={1} style={{ fontFamily: fonts.manrope.medium, fontSize: 12, color: colors.onSurfaceFaint }}>{t.dragHint}</Text>
          </View>
          <PressableScale
            onPress={onCustom}
            style={{ paddingVertical: 6, paddingHorizontal: 15, borderRadius: 9, backgroundColor: colors.primary }}
          >
            <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 12, color: colors.onPrimary }}>{t.done}</Text>
          </PressableScale>
        </View>
      ) : null}
    </View>
  );
}

// The "Custom" pill — manual/drag order, in three tiers:
//   • editing (just pressed, drag on)      → full gold gradient fill (the app's CTA gold)
//   • selected, not editing (after Done)   → subtle: same neutral fill as the active sort
//                                             pills, only gold-accented text/icon
//   • unselected (a sort field is active)  → neutral, like the other inactive pills
function CustomPill({ label, selected, editing, onPress }: { label: string; selected: boolean; editing: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  // primaryStrong is the AA-legible gold for text/icons on a surface (vs the gradient's onPrimary).
  const fg = editing ? colors.onPrimary : selected ? colors.primaryStrong : colors.onSurfaceFaint;
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 7, paddingHorizontal: 13 }}>
      <GripVertical size={13} color={fg} strokeWidth={2.2} />
      <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: fg }}>{label}</Text>
    </View>
  );

  if (editing) {
    return (
      <PressableScale onPress={onPress} style={{ borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: colors.primary }}>
        <LinearGradient colors={[colors.goldLight, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          {inner}
        </LinearGradient>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      style={{
        borderRadius: 10,
        borderWidth: 1,
        backgroundColor: selected ? colors.surfaceContainer : 'transparent',
        borderColor: selected ? colors.border : 'transparent',
      }}
    >
      {inner}
    </PressableScale>
  );
}

function SortChevron({ dir, color }: { dir: 'asc' | 'desc'; color: string }) {
  const r = useSharedValue(dir === 'desc' ? 0 : 180);
  useEffect(() => {
    r.set(withTiming(dir === 'desc' ? 0 : 180, { duration: 200 }));
  }, [dir, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.get()}deg` }] }));
  return (
    <Animated.View style={style}>
      <ChevronDown size={14} color={color} strokeWidth={2} />
    </Animated.View>
  );
}

function CollapsedHeader({
  t,
  avg,
  up,
  items,
  locale,
  insetsTop,
  mounted,
  scrollY,
}: {
  t: Strings;
  avg: number;
  up: boolean;
  items: Instrument[];
  locale: string;
  insetsTop: number;
  mounted: boolean;
  scrollY: SharedValue<number>;
}) {
  const colors = useThemeColors();
  // Title + pill fade in LATER than the mini-ticker (computed here to keep the animated
  // style local — the ticker's own earlier fade lives on the parent's collapsed wrapper).
  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [COLLAPSE, COLLAPSE + 46], [0, 1], Extrapolation.CLAMP),
  }));
  return (
    <GlassBar solid style={{ paddingTop: insetsTop, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}>
      <View style={{ height: 30, justifyContent: 'center' }}>
        {mounted ? <Ticker items={items} locale={locale} compact /> : null}
      </View>
      <Animated.View style={titleStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingVertical: 9 }}>
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 17, color: colors.onSurface }}>{t.tWatchlist}</Text>
          <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9, backgroundColor: up ? colors.successContainer : colors.errorContainer }}>
            <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 12.5, color: up ? colors.success : colors.error, fontVariant: ['tabular-nums'] }}>
              {fmtPct(avg)}
            </Text>
          </View>
        </View>
      </Animated.View>
    </GlassBar>
  );
}

function WatchlistEmpty({ t, onBrowse }: { t: Strings; onBrowse: () => void }) {
  const colors = useThemeColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 56, gap: 8 }}>
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 17, color: colors.onSurface }}>{t.wlEmptyT}</Text>
      <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 13.5, color: colors.onSurfaceFaint, textAlign: 'center', maxWidth: 260 }}>
        {t.wlEmptyS}
      </Text>
      <PressableScale
        onPress={onBrowse}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingVertical: 11, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}
      >
        <Compass size={16} color={colors.primary} strokeWidth={1.8} />
        <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 14, color: colors.primary }}>{t.browse}</Text>
      </PressableScale>
    </View>
  );
}

function WatchlistError({ t, onRetry }: { t: Strings; onRetry: () => void }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: 30, paddingTop: insets.top }}>
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 19, color: colors.onSurface, textAlign: 'center' }}>{t.errT}</Text>
      <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 14, color: colors.onSurfaceFaint, textAlign: 'center', marginTop: 10, maxWidth: 300 }}>
        {t.errS}
      </Text>
      <PressableScale onPress={onRetry} style={{ marginTop: 22, borderRadius: 14, overflow: 'hidden', paddingVertical: 14, paddingHorizontal: 30, backgroundColor: colors.primary }}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 15, color: colors.onPrimary }}>{t.tryAgain}</Text>
      </PressableScale>
    </View>
  );
}

function WatchlistSkeleton() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 40, paddingHorizontal: 22 }}>
      <Skeleton style={{ width: 160, height: 18, borderRadius: 6, marginTop: 10 }} />
      <Skeleton style={{ width: 200, height: 26, borderRadius: 8, marginTop: 10 }} />
      <Skeleton style={{ width: '100%', height: 150, borderRadius: radius.card, marginTop: 18 }} />
      <Skeleton style={{ width: 220, height: 30, borderRadius: 10, marginTop: 18 }} />
      <View style={{ marginTop: 16, gap: 18 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Skeleton style={{ width: 42, height: 42, borderRadius: 21 }} />
            <View style={{ flex: 1, gap: 6 }}>
              <Skeleton style={{ width: '55%', height: 14, borderRadius: 5 }} />
              <Skeleton style={{ width: '35%', height: 11, borderRadius: 5 }} />
            </View>
            <Skeleton style={{ width: 60, height: 22, borderRadius: 6 }} />
          </View>
        ))}
      </View>
    </View>
  );
}
