import { useRouter } from 'expo-router';
import { ChevronDown, Compass, Moon, Sun } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetRow, StarButton } from '@/components/asset-row';
import { GlassBar } from '@/components/glass-bar';
import { HeaderGlow } from '@/components/glow-backdrop';
import { NewsList } from '@/components/news-list';
import { ProfileAvatar } from '@/components/profile-avatar';
import { Skeleton } from '@/components/skeleton';
import { SummaryCard } from '@/components/summary-card';
import { SwipeRow } from '@/components/swipe-row';
import { Ticker } from '@/components/ticker';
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

  // Only mount the collapsed header's mini-ticker near/after the collapse point. Before
  // that it's invisible (opacity 0) but would otherwise re-map every instrument twice on
  // each 5s tick AND run a permanent marquee loop. Mounting ~40px early keeps the
  // cross-fade seamless. (Wins the per-tick reconciliation of an invisible doubled ticker.)
  const [collapsed, setCollapsed] = useState(false);
  useAnimatedReaction(
    () => scrollY.get() >= COLLAPSE - 40,
    (now, prev) => {
      if (now !== prev) runOnJS(setCollapsed)(now);
    },
  );

  const collapsedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [COLLAPSE, COLLAPSE + 46], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrollY.get(), [COLLAPSE, COLLAPSE + 46], [-14, 0], Extrapolation.CLAMP) }],
  }));
  const greetingStyle = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [0, 64], [1, 0], Extrapolation.CLAMP) }));

  const sentiment = vm.summary.up ? '#3ecf8e' : '#f0616d';

  // Gate the staggered entrance to the initial mount only: with virtualization, rows
  // mount lazily on scroll, and an ungated `entering` would re-fire FadeInDown as each
  // row scrolls into view (a flicker the prototype never shows). The first screenful
  // (mounted before introDone flips) animates exactly as before.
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
        <SortRow sort={vm.sort} sortDir={vm.sortDir} t={vm.t} onSort={vm.setSort} />
        <View style={{ height: 6 }} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ position: 'absolute', top: insets.top + 30, left: 0, right: 0, height: 280 }} pointerEvents="none">
        <HeaderGlow color={sentiment} />
      </View>

      <Animated.FlatList
        data={vm.rows}
        keyExtractor={(row: DecoratedInstrument) => row.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: layout.listBottomPad }}
        // Virtualization windowing. removeClippedSubviews is THE Android scroll
        // optimization (detaches off-screen rows from the native hierarchy → far lighter
        // composite, esp. at scroll start). Android only: on iOS it can blank cells and
        // iOS already scrolls fine. The entrance is gated by `introDone`, so on-screen
        // rows are never clipped mid-animation.
        initialNumToRender={8}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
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
          <View style={{ paddingHorizontal: 22 }}>
            {/* floatUp: staggered entrance (40ms step), matching the prototype. */}
            <Animated.View entering={!introDone && i < 14 ? FadeInDown.duration(480).delay(i * 40) : undefined}>
              <SwipeRow
                onTap={() => router.push({ pathname: '/detail', params: { id: row.id } })}
                onFavorite={() => vm.toggleFav(row.id)}
                onRemove={() => vm.removeWatch(row.id)}
                onLongPress={() => {
                  selectHaptic();
                  vm.openPeek(row.id);
                }}
              >
                <AssetRow
                  item={row}
                  locale={vm.locale}
                  trailing={
                    <StarButton
                      active={row.isFav}
                      onPress={() => {
                        selectHaptic();
                        vm.toggleFav(row.id);
                      }}
                    />
                  }
                />
              </SwipeRow>
            </Animated.View>
          </View>
        )}
        refreshControl={
          <RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.primary} colors={[colors.primary]} progressViewOffset={insets.top + 30} />
        }
      />

      {/* Collapsed header — fades in (with its own mini ticker) as the in-flow ticker scrolls away */}
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0 }, collapsedStyle]} pointerEvents="none">
        <CollapsedHeader t={vm.t} avg={vm.summary.avg} up={vm.summary.up} items={vm.instruments} locale={vm.locale} insetsTop={insets.top} mounted={collapsed} />
      </Animated.View>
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

function SortRow({ sort, sortDir, t, onSort }: { sort: SortKey | null; sortDir: 'asc' | 'desc'; t: Strings; onSort: (k: SortKey) => void }) {
  const colors = useThemeColors();
  const opts: { key: SortKey; label: string }[] = [
    { key: 'change', label: t.sChange },
    { key: 'price', label: t.sPrice },
    { key: 'name', label: t.sName },
  ];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 }}>
      <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: colors.onSurfaceFaint, marginRight: 2 }}>{t.sort}</Text>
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
    </View>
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
}: {
  t: Strings;
  avg: number;
  up: boolean;
  items: Instrument[];
  locale: string;
  insetsTop: number;
  mounted: boolean;
}) {
  const colors = useThemeColors();
  return (
    <GlassBar solid style={{ paddingTop: insetsTop, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}>
      <View style={{ height: 30, justifyContent: 'center' }}>
        {mounted ? <Ticker items={items} locale={locale} compact /> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingVertical: 9 }}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 17, color: colors.onSurface }}>{t.tWatchlist}</Text>
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9, backgroundColor: up ? colors.successContainer : colors.errorContainer }}>
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 12.5, color: up ? colors.success : colors.error, fontVariant: ['tabular-nums'] }}>
            {fmtPct(avg)}
          </Text>
        </View>
      </View>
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
