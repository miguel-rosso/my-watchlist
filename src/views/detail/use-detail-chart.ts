import { useEffect, useMemo, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

import type { Instrument } from '@/models/domain/instrument';
import { useCountUp } from '@/hooks/use-count-up';
import { useThemeColors } from '@/theme/use-theme-colors';
import { buildCandles, scrubIndex, scrubLabel } from '@/utils/chart';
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

  const scrubbing = scrubIdx != null && scrubIdx >= 0 && scrubIdx < series.length;
  const displayPrice = scrubbing ? series[scrubIdx as number] : introDone ? instrument.price : counted;
  // While scrubbing, change is vs the chart's own start (range-appropriate); the headline
  // (non-scrub) change stays vs the 24h base.
  const displayPct = scrubbing ? ((series[scrubIdx as number] - series[0]) / series[0]) * 100 : vm.chg;
  const up = displayPct >= 0;
  const priceColor = vm.flashDir && !scrubbing ? (vm.flashDir === 'up' ? colors.success : colors.error) : colors.onSurface;
  const dateLabel = scrubbing ? scrubLabel(vm.range, scrubIdx as number, series.length, vm.locale) : null;

  const candles = useMemo(
    () =>
      vm.chartType === 'candle'
        ? buildCandles(instrument.candles?.[vm.range] ?? [], instrument.volumes?.[vm.range] ?? [])
        : null,
    [vm.chartType, instrument, vm.range],
  );
  const scrubCandle = scrubbing && candles ? candles[scrubIdx as number] : null;

  // Scrub: a horizontal pan over the chart maps x → series index. failOffsetY lets a vertical
  // drag scroll instead; onStart (not onBegin) so it only scrubs after intent. The chart is
  // full-bleed: 8px wider each side than the 22-padded content. chartW is the SVG content width.
  const chartW = width - 28;
  // Keep the 320×186 viewBox aspect ratio so the chart never stretches.
  const chartHeight = Math.round((chartW * 186) / 320);
  // The chart insets its line by p=8 in a 320-wide viewBox (data spans 8/320..312/320 of the
  // rendered width) — normalise the gesture x to that inner range.
  const CHART_INSET = 8 / 320;
  // Crosshair x (px from the chart frame's left edge) for the floating scrub date label:
  // viewBox X(i) = (i/(n-1))*(320-16)+8, mapped to the SVG width, offset by the 14px inset.
  const sN = series.length;
  const scrubVbX = scrubbing ? (((scrubIdx as number) / (sN - 1)) * (320 - 16) + 8) : 0;
  const scrubLabelLeft = 14 + (scrubVbX / 320) * chartW;
  const onScrub = (x: number) => {
    const f = (x / chartW - CHART_INSET) / (1 - 2 * CHART_INSET);
    setScrubIdx(scrubIndex(f, series.length));
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onStart((e) => runOnJS(onScrub)(e.x))
    .onUpdate((e) => runOnJS(onScrub)(e.x))
    .onEnd(() => runOnJS(setScrubIdx)(null))
    .onFinalize(() => runOnJS(setScrubIdx)(null));

  return {
    scrubIdx,
    setScrubIdx,
    labelW,
    setLabelW,
    scrubbing,
    displayPrice,
    displayPct,
    up,
    priceColor,
    dateLabel,
    candles,
    scrubCandle,
    chartW,
    chartHeight,
    CHART_INSET,
    sN,
    scrubVbX,
    scrubLabelLeft,
    onScrub,
    pan,
  };
}
