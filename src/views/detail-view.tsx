import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bell, CandlestickChart, ChevronLeft, LineChart, Star } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/data-display/avatar';
import { CandleChart } from '@/components/chart/candle-chart';
import { DetailChart } from '@/components/chart/detail-chart';
import { GlassBar } from '@/components/layout/glass-bar';
import { GlowBlob } from '@/components/decoration/glow-backdrop';
import { NewsList } from '@/components/data-display/news-list';
import { Odometer } from '@/components/data-display/odometer';
import { useCountUp } from '@/hooks/use-count-up';
import { Segmented } from '@/components/ui/segmented';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Range } from '@/models/domain/instrument';
import { CHART_NEG, CHART_POS, layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { buildCandles, scrubIndex, scrubLabel } from '@/utils/chart';
import { fmtNum, fmtPct, monogram } from '@/utils/format';
import { selectHaptic, softHaptic } from '@/utils/haptics';
import { useDetailViewModel } from '@/viewmodels/use-detail-view-model';

const RANGES: Range[] = ['1D', '1W', '1M', '1Y'];

export function DetailView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vm = useDetailViewModel(id ?? '');
  if (!vm.instrument) return <DetailMissing />;
  return <DetailReady vm={vm} />;
}

function DetailReady({ vm }: { vm: ReturnType<typeof useDetailViewModel> }) {
  const colors = useThemeColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const instrument = vm.instrument!;

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scrollY.set(e.contentOffset.y));
  const heroStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, 150], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: scrollY.get() * 0.4 }],
  }));

  const [scrubIdx, setScrubIdx] = useState<number | null>(null);
  const [labelW, setLabelW] = useState(0);
  // Count the hero price up from 0 on open, then track live (unless scrubbing).
  const [mountPrice] = useState(instrument.price);
  const counted = useCountUp(mountPrice, 700);
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), 720);
    return () => clearTimeout(t);
  }, []);

  const scrubbing = scrubIdx != null && scrubIdx >= 0 && scrubIdx < vm.series.length;
  const displayPrice = scrubbing ? vm.series[scrubIdx as number] : introDone ? instrument.price : counted;
  // While scrubbing, show change relative to the chart's own start (range-appropriate);
  // the headline (non-scrub) change stays vs the 24h base.
  const displayPct = scrubbing ? ((vm.series[scrubIdx as number] - vm.series[0]) / vm.series[0]) * 100 : vm.chg;
  const up = displayPct >= 0;
  const priceColor = vm.flashDir && !scrubbing ? (vm.flashDir === 'up' ? colors.success : colors.error) : colors.onSurface;
  const dateLabel = scrubbing ? scrubLabel(vm.range, scrubIdx as number, vm.series.length, vm.locale) : null;

  const candles = useMemo(() => (vm.chartType === 'candle' ? buildCandles(vm.series) : null), [vm.chartType, vm.series]);
  const scrubCandle = scrubbing && candles ? candles[scrubIdx as number] : null;

  // Scrub: a horizontal pan over the chart maps x → series index. failOffsetY lets a
  // vertical drag scroll instead; onStart (not onBegin) so it only scrubs after intent.
  // The chart is full-bleed: 8px wider each side than the 22-padded content (the
  // prototype's chart frame insets 14px, the rest 22px). chartW is the SVG content width.
  const chartW = width - 28;
  // Match the prototype's height:auto: keep the 320×186 viewBox aspect ratio so the
  // chart never stretches.
  const chartHeight = Math.round((chartW * 186) / 320);
  // The chart insets its line by p=8 in a 320-wide viewBox, so the data spans
  // 8/320..312/320 of the rendered width — normalise the gesture x to that inner range.
  const CHART_INSET = 8 / 320;
  // Crosshair x (px from the chart frame's left edge) for the floating scrub date label:
  // viewBox X(i) = (i/(n-1))*(320-16)+8, mapped to the SVG width, offset by the 14px inset.
  const sN = vm.series.length;
  const scrubVbX = scrubbing ? (((scrubIdx as number) / (sN - 1)) * (320 - 16) + 8) : 0;
  const scrubLabelLeft = 14 + (scrubVbX / 320) * chartW;
  const onScrub = (x: number) => {
    const f = (x / chartW - CHART_INSET) / (1 - 2 * CHART_INSET);
    setScrubIdx(scrubIndex(f, vm.series.length));
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onStart((e) => runOnJS(onScrub)(e.x))
    .onUpdate((e) => runOnJS(onScrub)(e.x))
    .onEnd(() => runOnJS(setScrubIdx)(null))
    .onFinalize(() => runOnJS(setScrubIdx)(null));

  // 38×38 rounded chrome shared by the three header buttons (back / alert / fav).
  const headerBtnStyle = {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 66, paddingHorizontal: 22, paddingBottom: insets.bottom + 30 }}
      >
        {/* Hero */}
        <Animated.View style={heroStyle}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, marginTop: 20 }}>
            <Avatar id={instrument.id} mono={monogram(instrument)} size={52} elevated />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.bold, fontSize: 19, color: colors.onSurface }}>
                {instrument.name}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3 }}>
                <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.onSurfaceFaint }}>
                  {vm.typeLabel}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.success }} />
                  <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 11, color: colors.success }}>{vm.openLabel}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* big price + change pill share one baseline row (align flex-end) */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 18 }}>
            <Odometer
              value={fmtNum(displayPrice, instrument.dp, vm.locale)}
              color={priceColor}
              fontSize={40}
              weight="bold"
              lineHeight={40}
              letterSpacing={-0.8}
            />
            <View style={{ marginBottom: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9, backgroundColor: up ? colors.successContainer : colors.errorContainer }}>
              <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 13, color: up ? colors.success : colors.error, fontVariant: ['tabular-nums'] }}>
                {fmtPct(displayPct)}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Chart frame — full-bleed (8px wider each side than the 22-padded content, like the
            prototype's padding:18px 14px on a full-width relative container). The glow, toggle,
            OHLC chip and scrub label float over the chart; the SVG sits inset 18 top / 14 sides. */}
        <View style={{ position: 'relative', marginHorizontal: -22 }}>
          {/* soft sentiment glow behind the chart */}
          <View style={{ position: 'absolute', top: 40, left: 0, right: 0, alignItems: 'center', zIndex: 0 }} pointerEvents="none">
            <GlowBlob color={vm.up ? CHART_POS : CHART_NEG} size={Math.round(width * 0.62)} height={96} opacity={0.16} />
          </View>

          {/* line / candle toggle group (single border on the group; buttons are borderless) */}
          <View
            style={{
              position: 'absolute',
              top: 0,
              right: 16,
              zIndex: 4,
              flexDirection: 'row',
              gap: 3,
              padding: 3,
              borderRadius: 10,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <ChartTypeButton active={vm.chartType === 'line'} Icon={LineChart} onPress={() => vm.setChartType('line')} />
            <ChartTypeButton active={vm.chartType === 'candle'} Icon={CandlestickChart} onPress={() => vm.setChartType('candle')} />
          </View>

          {/* OHLC read-out (candle scrub), floating top-left over the chart */}
          {scrubCandle ? (
            <View
              style={{
                position: 'absolute',
                top: 26,
                left: 18,
                zIndex: 5,
                flexDirection: 'row',
                gap: 11,
                paddingVertical: 6,
                paddingHorizontal: 11,
                borderRadius: 9,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                shadowColor: '#000',
                shadowOpacity: 0.6,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 6 },
              }}
            >
              {(['o', 'h', 'l', 'c'] as const).map((k) => {
                const valColor =
                  k === 'o' ? colors.onSurface : k === 'h' ? colors.success : k === 'l' ? colors.error : scrubCandle.up ? colors.success : colors.error;
                return (
                  <View key={k} style={{ flexDirection: 'row', gap: 4 }}>
                    <Text style={{ fontFamily: fonts.grotesk.regular, fontSize: 11, color: colors.onSurfaceFaint }}>{k.toUpperCase()}</Text>
                    <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 11, color: valColor, fontVariant: ['tabular-nums'] }}>
                      {fmtNum(scrubCandle[k], instrument.dp, vm.locale)}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* floating scrub date label, centered on the crosshair */}
          {scrubbing && dateLabel ? (
            <View
              onLayout={(e) => setLabelW(e.nativeEvent.layout.width)}
              style={{
                position: 'absolute',
                top: 2,
                left: scrubLabelLeft,
                transform: [{ translateX: -labelW / 2 }],
                zIndex: 5,
                paddingVertical: 3,
                paddingHorizontal: 8,
                borderRadius: 7,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 11, color: colors.onSurfaceMuted }}>{dateLabel}</Text>
            </View>
          ) : null}

          {/* chart SVG + scrub gesture (inset 18 top / 14 sides within the full-bleed frame) */}
          <GestureDetector gesture={pan}>
            <View style={{ marginTop: 18, marginHorizontal: 14, height: chartHeight, zIndex: 1 }} collapsable={false}>
              {vm.chartType === 'line' ? (
                <DetailChart series={vm.series} up={vm.up} height={chartHeight} scrubIdx={scrubIdx} animateKey={`${instrument.id}:${vm.range}`} />
              ) : (
                <CandleChart series={vm.series} height={chartHeight} scrubIdx={scrubIdx} />
              )}
            </View>
          </GestureDetector>
        </View>

        {/* Range tabs */}
        <View style={{ marginTop: 14 }}>
          <Segmented
            variant="range"
            options={RANGES.map((r) => ({ key: r, label: r }))}
            value={vm.range}
            onChange={(k) => {
              selectHaptic();
              vm.setRange(k as Range);
            }}
          />
        </View>

        {/* Stats */}
        <StatsGrid stats={vm.stats} />

        {/* About */}
        <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.72, color: colors.onSurfaceFaint, marginTop: 24 }}>{vm.t.about}</Text>
        <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 14, lineHeight: 22, color: colors.onSurfaceMuted, marginTop: 8 }}>{vm.about}</Text>

        {/* News */}
        <View style={{ marginTop: 22 }}>
          <NewsList title={vm.t.latestNews} count={2} />
        </View>

        {/* Watch CTA — inline at the end of the scroll (the prototype scrolls it, not pinned) */}
        <View style={{ marginTop: 22 }}>
          <WatchCta
            inWatch={vm.isWatched}
            addLabel={vm.t.addWl}
            removeLabel={vm.t.removeWl}
            onPress={() => {
              softHaptic();
              vm.toggleWatch(instrument.id);
            }}
          />
        </View>
      </Animated.ScrollView>

      {/* Sticky top bar — back + symbol on the left, alert + fav on the right */}
      <GlassBar solid style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: colors.divider }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <PressableScale onPress={() => router.back()} style={headerBtnStyle}>
              <ChevronLeft size={20} color={colors.onSurface} strokeWidth={2} />
            </PressableScale>
            <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 14, letterSpacing: 0.28, color: colors.onSurfaceMuted }}>{instrument.symbol}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <PressableScale onPress={() => vm.openAlertSheet(instrument.id)} style={headerBtnStyle}>
              <Bell size={18} color={vm.alert ? colors.primary : colors.onSurfaceMuted} fill={vm.alert ? colors.primary : 'transparent'} strokeWidth={1.7} />
            </PressableScale>
            <PressableScale
              onPress={() => {
                selectHaptic();
                vm.toggleFav(instrument.id);
              }}
              style={headerBtnStyle}
            >
              <Star size={19} color={vm.isFav ? colors.primary : colors.onSurfaceMuted} fill={vm.isFav ? colors.primary : 'transparent'} strokeWidth={1.5} />
            </PressableScale>
          </View>
        </View>
      </GlassBar>
    </View>
  );
}

function ChartTypeButton({ active, Icon, onPress }: { active: boolean; Icon: typeof LineChart; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <PressableScale
      onPress={onPress}
      style={{
        width: 32,
        height: 24,
        borderRadius: 7,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? colors.surfaceContainer : 'transparent',
      }}
    >
      <Icon size={15} color={active ? colors.primary : colors.onSurfaceFaint} strokeWidth={2.2} />
    </PressableScale>
  );
}

function StatsGrid({ stats }: { stats: { l: string; v: string }[] }) {
  const colors = useThemeColors();
  return (
    <View style={{ marginTop: 22, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.surface }}>
      {stats.map((s, i) => (
        <View
          key={i}
          style={{
            width: '50%',
            paddingVertical: 14,
            paddingHorizontal: 16,
            borderColor: colors.border,
            borderRightWidth: i % 2 === 0 ? 1 : 0,
            borderBottomWidth: i < stats.length - 2 ? 1 : 0,
          }}
        >
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 11.5, color: colors.onSurfaceFaint }}>{s.l}</Text>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 15, color: colors.onSurface, marginTop: 4, fontVariant: ['tabular-nums'] }}>{s.v}</Text>
        </View>
      ))}
    </View>
  );
}

// Watch CTA — gold-gradient "add" / outlined neg "remove", inline at the foot of the scroll.
function WatchCta({ inWatch, addLabel, removeLabel, onPress }: { inWatch: boolean; addLabel: string; removeLabel: string; onPress: () => void }) {
  const colors = useThemeColors();
  if (inWatch) {
    return (
      <PressableScale
        onPress={onPress}
        style={{ height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}
      >
        <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 15, color: colors.error }}>{removeLabel}</Text>
      </PressableScale>
    );
  }
  return (
    <PressableScale onPress={onPress} style={{ height: 52, borderRadius: 14, overflow: 'hidden' }}>
      <LinearGradient colors={[colors.goldLight, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 15, color: colors.onPrimary }}>{addLabel}</Text>
      </View>
    </PressableScale>
  );
}

function DetailMissing() {
  const colors = useThemeColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 20, paddingHorizontal: 22 }}>
      <PressableScale onPress={() => router.back()} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
        <ChevronLeft size={24} color={colors.onSurface} strokeWidth={2} />
      </PressableScale>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: layout.tabBarHeight }}>
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 18, color: colors.onSurface }}>—</Text>
      </View>
    </View>
  );
}
