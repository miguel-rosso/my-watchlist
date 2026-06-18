import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ActivityIndicator, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NewsList } from '@/components/data-display/news-list';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import type { Range } from '@/models/domain/instrument';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic, softHaptic } from '@/utils/haptics';
import { useDetailViewModel } from '@/viewmodels/use-detail-view-model';

import { DetailChartFrame } from './detail/detail-chart-frame';
import { DetailHero } from './detail/detail-hero';
import { DetailTopBar } from './detail/detail-top-bar';
import { StatsGrid } from './detail/stats-grid';
import { useDetailChart } from './detail/use-detail-chart';
import { WatchCta } from './detail/watch-cta';

const RANGES: Range[] = ['1D', '1W', '1M', '1Y'];

export function DetailView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vm = useDetailViewModel(id ?? '');
  // A coin opened from Search is hydrated by loadDetail; show a spinner while it resolves, error+retry if it fails.
  if (!vm.instrument) return <DetailMissing loading={!vm.chartError} error={vm.chartError} onRetry={vm.retry} t={vm.t} />;
  return <DetailReady vm={vm} />;
}

function DetailReady({ vm }: { vm: ReturnType<typeof useDetailViewModel> }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const instrument = vm.instrument!;

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scrollY.set(e.contentOffset.y));
  const heroStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, 150], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: scrollY.get() * 0.4 }],
  }));

  const chart = useDetailChart(vm, instrument, width);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 66, paddingHorizontal: 22, paddingBottom: insets.bottom + 30 }}
      >
        <Animated.View style={heroStyle}>
          <DetailHero
            instrument={instrument}
            categoryLabel={vm.categoryLabel}
            openLabel={vm.openLabel}
            locale={vm.locale}
            displayPrice={chart.displayPrice}
            priceColor={chart.priceColor}
            up={chart.up}
            displayPct={chart.displayPct}
          />
        </Animated.View>

        <DetailChartFrame
          instrument={instrument}
          width={width}
          series={vm.series}
          loading={vm.loading}
          chartError={vm.chartError}
          onRetry={vm.retry}
          errLabel={vm.t.chartErr}
          retryLabel={vm.t.tryAgain}
          range={vm.range}
          up={vm.up}
          chartType={vm.chartType}
          setChartType={vm.setChartType}
          scrubIdx={chart.scrubIdx}
          setLabelW={chart.setLabelW}
          labelW={chart.labelW}
          scrubbing={chart.scrubbing}
          dateLabel={chart.dateLabel}
          scrubCandle={chart.scrubCandle}
          scrubLabelLeft={chart.scrubLabelLeft}
          chartHeight={chart.chartHeight}
          locale={vm.locale}
          pan={chart.pan}
        />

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

        <StatsGrid stats={vm.stats} />

        <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.72, color: colors.onSurfaceFaint, marginTop: 24 }}>{vm.t.about}</Text>
        <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 14, lineHeight: 22, color: colors.onSurfaceMuted, marginTop: 8 }}>{vm.about}</Text>

        <View style={{ marginTop: 22 }}>
          <NewsList title={vm.t.marketNews} count={2} items={vm.news} />
        </View>

        {/* Watch CTA — inline at the end of the scroll, not pinned */}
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
      <DetailTopBar
        instrument={instrument}
        alert={vm.alert}
        isFav={vm.isFav}
        openAlertSheet={vm.openAlertSheet}
        toggleFav={vm.toggleFav}
      />
    </View>
  );
}

function DetailMissing({
  loading,
  error,
  onRetry,
  t,
}: {
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  t: { chartErr: string; tryAgain: string };
}) {
  const colors = useThemeColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 20, paddingHorizontal: 22 }}>
      <PressableScale onPress={() => router.back()} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
        <ChevronLeft size={24} color={colors.onSurface} strokeWidth={2} />
      </PressableScale>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: layout.tabBarHeight }}>
        {error ? (
          <>
            <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 14, color: colors.onSurfaceFaint }}>{t.chartErr}</Text>
            <PressableScale
              onPress={onRetry}
              style={{ paddingVertical: 8, paddingHorizontal: 18, borderRadius: 9, backgroundColor: colors.surfaceContainer, borderWidth: 1, borderColor: colors.border }}
            >
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 14, color: colors.primary }}>{t.tryAgain}</Text>
            </PressableScale>
          </>
        ) : (
          <ActivityIndicator color={colors.onSurfaceFaint} />
        )}
      </View>
    </View>
  );
}
