import { useEffect, useMemo, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

import type { Instrument } from '@/models/domain/instrument';
import { useCountUp } from '@/hooks/use-count-up';
import { useThemeColors } from '@/theme/use-theme-colors';
import { buildCandles, scrubCandleIndex, scrubIndex, scrubLabel } from '@/utils/chart';
import type { useDetailViewModel } from '@/viewmodels/use-detail-view-model';

type DetailVM = ReturnType<typeof useDetailViewModel>;

// Owns the VIEW-LOCAL chart state + derivations: scrubIdx/labelW, the hero count-up + introDone gate,
// the scrub Pan gesture, the chart geometry, and the scrubbing/display* derived values. Kept in the
// view layer (not the VM) because it depends on view-local state (scrubIdx, introDone, the count-up).
export function useDetailChart(vm: DetailVM, instrument: Instrument, width: number) {
  const colors = useThemeColors();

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

  // Guard: series may be undefined while loadDetail is in flight.
  const series = vm.series ?? [];

  // Depend on the exact per-range series (stable across price polls), not the whole instrument object —
  // mergeLive re-allocates the instrument every tick, but candles/volumes only change after loadDetail.
  const candleBars = instrument.candles?.[vm.range];
  const candleVols = instrument.volumes?.[vm.range];
  const candles = useMemo(
    () => (vm.chartType === 'candle' ? buildCandles(candleBars ?? [], candleVols ?? []) : null),
    [vm.chartType, candleBars, candleVols],
  );

  // Scrub count depends on chart type: candle mode uses candle slots, line mode uses series points.
  const isCandle = vm.chartType === 'candle';
  const scrubN = isCandle ? (candles?.length ?? 0) : series.length;
  const scrubbing = scrubIdx != null && scrubIdx >= 0 && scrubIdx < scrubN;

  // displayPrice/displayPct: in candle mode derive from the scrubbed candle's close.
  const firstCandleClose = candles && candles.length > 0 ? candles[0].c : 0;
  const scrubbedCandleClose = scrubbing && isCandle && candles ? candles[scrubIdx as number].c : 0;
  const displayPrice = scrubbing
    ? isCandle
      ? scrubbedCandleClose
      : series[scrubIdx as number]
    : introDone
      ? instrument.price
      : counted;
  // Resting (non-scrub) change tracks the SELECTED range so the headline % matches the chart period:
  // 1D stays on the 24h base (same as the watchlist rows); 1W/1M/1Y derive from the loaded series/candles.
  const restingPct =
    vm.range === '1D'
      ? vm.chg
      : isCandle
        ? candles && candles.length > 1 && candles[0].c !== 0
          ? ((candles[candles.length - 1].c - candles[0].c) / candles[0].c) * 100
          : vm.chg
        : series.length > 1 && series[0] !== 0
          ? ((series[series.length - 1] - series[0]) / series[0]) * 100
          : vm.chg;
  // While scrubbing, change is vs the chart's own start (range-appropriate).
  const displayPct = scrubbing
    ? isCandle
      ? firstCandleClose !== 0
        ? ((scrubbedCandleClose - firstCandleClose) / firstCandleClose) * 100
        : 0
      : series[0] !== 0
        ? ((series[scrubIdx as number] - series[0]) / series[0]) * 100
        : 0
    : restingPct;
  const up = displayPct >= 0;
  const priceColor = vm.flashDir && !scrubbing ? (vm.flashDir === 'up' ? colors.success : colors.error) : colors.onSurface;
  // Real per-point timestamp for the scrub label: candle mode reads the bar's own `t`, line mode the
  // parallel historyTimes series. Both come straight from CoinGecko; scrubLabel falls back to the i/n
  // reconstruction if a timestamp is missing (e.g. pre-timestamp cached data).
  const histTimes = instrument.historyTimes?.[vm.range];
  const scrubTimeMs = scrubbing
    ? isCandle
      ? candleBars?.[scrubIdx as number]?.t
      : histTimes?.[scrubIdx as number]
    : undefined;
  const dateLabel = scrubbing ? scrubLabel(vm.range, scrubIdx as number, scrubN, vm.locale, scrubTimeMs) : null;

  const scrubCandle = scrubbing && candles ? candles[scrubIdx as number] : null;

  // Scrub: a horizontal pan over the chart maps x → series index. failOffsetY lets a vertical
  // drag scroll instead; onStart (not onBegin) so it only scrubs after intent. The chart is
  // full-bleed: 8px wider each side than the 22-padded content. chartW is the SVG content width.
  const chartW = width - 28;
  // Keep the 320×186 viewBox aspect ratio so the chart never stretches.
  const chartHeight = Math.round((chartW * 186) / 320);
  // The chart insets its content by p=8 in a 320-wide viewBox (data spans 8/320..312/320).
  const CHART_INSET = 8 / 320;
  // Crosshair x (viewBox units) for the floating label. Line: edge-to-edge formula; candle: slot-centered.
  const sN = series.length;
  const p = 8;
  const scrubVbX = scrubbing
    ? isCandle && candles && candles.length > 0
      ? p + ((scrubIdx as number) + 0.5) * ((320 - 2 * p) / candles.length)
      : sN > 1
        ? ((scrubIdx as number) / (sN - 1)) * (320 - 16) + 8
        : 8
    : 0;
  const scrubLabelLeft = 14 + (scrubVbX / 320) * chartW;
  const onScrub = (x: number) => {
    const f = (x / chartW - CHART_INSET) / (1 - 2 * CHART_INSET);
    if (isCandle && candles) {
      setScrubIdx(scrubCandleIndex(f, candles.length));
    } else {
      setScrubIdx(scrubIndex(f, series.length));
    }
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onStart((e) => runOnJS(onScrub)(e.x))
    .onUpdate((e) => runOnJS(onScrub)(e.x))
    .onEnd(() => runOnJS(setScrubIdx)(null))
    .onFinalize(() => runOnJS(setScrubIdx)(null));

  // Only what detail-view.tsx consumes; the rest (candles/chartW/CHART_INSET/sN/scrubVbX/onScrub/setScrubIdx)
  // stay as locals used internally above (and captured by the pan gesture).
  return {
    scrubIdx,
    labelW,
    setLabelW,
    scrubbing,
    displayPrice,
    displayPct,
    up,
    priceColor,
    dateLabel,
    scrubCandle,
    chartHeight,
    scrubLabelLeft,
    pan,
  };
}
