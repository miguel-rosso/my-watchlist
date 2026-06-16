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

import { Avatar } from '@/components/avatar';
import { CandleChart } from '@/components/candle-chart';
import { DetailChart } from '@/components/detail-chart';
import { GlassBar } from '@/components/glass-bar';
import { GlowBlob } from '@/components/glow-backdrop';
import { NewsList } from '@/components/news-list';
import { Odometer } from '@/components/odometer';
import { useCountUp } from '@/components/use-count-up';
import { Segmented } from '@/components/segmented';
import { LiveDot } from '@/components/live-dot';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Range } from '@/models/domain/instrument';
import { layout, fonts } from '@/theme/tokens';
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
  const chartW = width - 44;
  // Match the prototype's height:auto: keep the 320×186 viewBox aspect ratio so the
  // chart never stretches.
  const chartHeight = Math.round((chartW * 186) / 320);
  // The chart insets its line by p=8 in a 320-wide viewBox, so the data spans
  // 8/320..312/320 of the rendered width — normalise the gesture x to that inner range.
  const CHART_INSET = 8 / 320;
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 52, paddingHorizontal: 22, paddingBottom: insets.bottom + 110 }}
      >
        {/* Hero */}
        <Animated.View style={heroStyle}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 }}>
            <Avatar id={instrument.id} mono={monogram(instrument)} size={52} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.bold, fontSize: 19, color: colors.onSurface }}>
                {instrument.name}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3 }}>
                <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: colors.onSurfaceFaint }}>{vm.typeLabel}</Text>
                <View style={{ width: 3, height: 3, borderRadius: 2, backgroundColor: colors.onSurfaceDim }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <LiveDot live size={6} />
                  <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: colors.onSurfaceFaint }}>{vm.openLabel}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={{ marginTop: 16, alignItems: 'flex-start' }}>
            <Odometer
              value={fmtNum(displayPrice, instrument.dp, vm.locale)}
              color={priceColor}
              fontSize={40}
              weight="bold"
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
              <View style={{ paddingHorizontal: 11, paddingVertical: 5, borderRadius: 9, backgroundColor: up ? colors.successContainer : colors.errorContainer }}>
                <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 14, color: up ? colors.success : colors.error, fontVariant: ['tabular-nums'] }}>
                  {fmtPct(displayPct)}
                </Text>
              </View>
              {dateLabel ? <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 13, color: colors.onSurfaceFaint }}>{dateLabel}</Text> : null}
            </View>
          </View>
        </Animated.View>

        {/* Chart controls */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 18, gap: 6 }}>
          <ChartTypeButton active={vm.chartType === 'line'} Icon={LineChart} onPress={() => vm.setChartType('line')} />
          <ChartTypeButton active={vm.chartType === 'candle'} Icon={CandlestickChart} onPress={() => vm.setChartType('candle')} />
        </View>

        {/* OHLC read-out (candle scrub) */}
        {scrubCandle ? (
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 10 }}>
            {(['o', 'h', 'l', 'c'] as const).map((k) => (
              <View key={k} style={{ flexDirection: 'row', gap: 4 }}>
                <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11, color: colors.onSurfaceDim, textTransform: 'uppercase' }}>{k}</Text>
                <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 11.5, color: colors.onSurface, fontVariant: ['tabular-nums'] }}>
                  {fmtNum(scrubCandle[k], instrument.dp, vm.locale)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Chart (with the soft sentiment glow behind it, like the prototype) */}
        <GestureDetector gesture={pan}>
          <View style={{ marginTop: 8, height: chartHeight }} collapsable={false}>
            <View style={{ position: 'absolute', left: 0, right: 0, top: chartHeight * 0.12, alignItems: 'center' }} pointerEvents="none">
              <GlowBlob color={vm.up ? '#3ecf8e' : '#f0616d'} size={Math.round(chartW * 0.95)} height={Math.round(chartHeight * 0.85)} opacity={0.16} />
            </View>
            {vm.chartType === 'line' ? (
              <DetailChart series={vm.series} up={vm.up} height={chartHeight} scrubIdx={scrubIdx} animateKey={`${instrument.id}:${vm.range}`} />
            ) : (
              <CandleChart series={vm.series} height={chartHeight} scrubIdx={scrubIdx} />
            )}
          </View>
        </GestureDetector>

        {/* Range tabs */}
        <View style={{ marginTop: 12 }}>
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
        <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.72, color: colors.onSurfaceMuted, marginTop: 26 }}>{vm.t.about}</Text>
        <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 14, lineHeight: 22, color: colors.onSurfaceMuted, marginTop: 10 }}>{vm.about}</Text>

        {/* News */}
        <View style={{ marginTop: 26 }}>
          <NewsList title={vm.t.latestNews} count={2} />
        </View>
      </Animated.ScrollView>

      {/* Sticky top bar */}
      <GlassBar blur={20} style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}>
        <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 }}>
          <PressableScale onPress={() => router.back()} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
            <ChevronLeft size={24} color={colors.onSurface} strokeWidth={2} />
          </PressableScale>
          <Text style={{ flex: 1, textAlign: 'center', fontFamily: fonts.grotesk.bold, fontSize: 16, color: colors.onSurface }}>{instrument.symbol}</Text>
          <PressableScale onPress={() => vm.openAlertSheet(instrument.id)} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
            <Bell size={20} color={vm.alert ? colors.primary : colors.onSurfaceMuted} fill={vm.alert ? colors.primary : 'transparent'} strokeWidth={1.8} />
          </PressableScale>
          <PressableScale
            onPress={() => {
              selectHaptic();
              vm.toggleFav(instrument.id);
            }}
            style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}
          >
            <Star size={20} color={vm.isFav ? colors.primary : colors.onSurfaceMuted} fill={vm.isFav ? colors.primary : 'transparent'} strokeWidth={1.8} />
          </PressableScale>
        </View>
      </GlassBar>

      {/* Bottom CTA */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingTop: 10, paddingBottom: insets.bottom + 10, backgroundColor: colors.background, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }}>
        <PressableScale
          onPress={() => {
            softHaptic();
            vm.toggleWatch(instrument.id);
          }}
          style={{
            height: 52,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: vm.isWatched ? 'transparent' : colors.primary,
            borderWidth: vm.isWatched ? 1 : 0,
            borderColor: colors.error,
          }}
        >
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 15, color: vm.isWatched ? colors.error : colors.onPrimary }}>
            {vm.isWatched ? vm.t.removeWl : vm.t.addWl}
          </Text>
        </PressableScale>
      </View>
    </View>
  );
}

function ChartTypeButton({ active, Icon, onPress }: { active: boolean; Icon: typeof LineChart; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <PressableScale
      onPress={onPress}
      style={{
        width: 34,
        height: 34,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? colors.surfaceContainer : 'transparent',
        borderWidth: 1,
        borderColor: active ? colors.border : 'transparent',
      }}
    >
      <Icon size={17} color={active ? colors.primary : colors.onSurfaceFaint} strokeWidth={1.8} />
    </PressableScale>
  );
}

function StatsGrid({ stats }: { stats: { l: string; v: string }[] }) {
  const colors = useThemeColors();
  return (
    <View style={{ marginTop: 22, borderRadius: 16, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.divider, flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.surface }}>
      {stats.map((s, i) => (
        <View
          key={i}
          style={{
            width: '50%',
            padding: 14,
            borderColor: colors.divider,
            borderRightWidth: i % 2 === 0 ? StyleSheet.hairlineWidth : 0,
            borderBottomWidth: i < stats.length - 2 ? StyleSheet.hairlineWidth : 0,
          }}
        >
          <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12, color: colors.onSurfaceFaint }}>{s.l}</Text>
          <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 15, color: colors.onSurface, marginTop: 4, fontVariant: ['tabular-nums'] }}>{s.v}</Text>
        </View>
      ))}
    </View>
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
