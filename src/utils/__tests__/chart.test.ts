import { buildCandles, buildChart, scrubIndex, sparkPoints } from '@/utils/chart';
import type { OhlcBar } from '@/models/domain/instrument';

describe('chart', () => {
  const series = [10, 12, 11, 13, 14, 13, 15];

  it('buildChart generates points, closed area and color by direction', () => {
    const up = buildChart(series, true);
    expect(up.pts.split(' ')).toHaveLength(series.length);
    expect(up.area.startsWith('M')).toBe(true);
    expect(up.area.endsWith('Z')).toBe(true);
    expect(up.color).toBe('#3ecf8e');
    expect(buildChart(series, false).color).toBe('#f0616d');
  });

  it('sparkPoints returns points and the Y of the last one', () => {
    const { pts, endY } = sparkPoints(series, 46, 20);
    expect(pts.split(' ')).toHaveLength(series.length);
    expect(typeof endY).toBe('number');
  });

  it('scrubIndex maps 0..1 to a valid index and clamps it', () => {
    expect(scrubIndex(0, series.length)).toBe(0);
    expect(scrubIndex(1, series.length)).toBe(series.length - 1);
    expect(scrubIndex(0.5, series.length)).toBe(3);
    expect(scrubIndex(-5, series.length)).toBe(0);
    expect(scrubIndex(5, series.length)).toBe(series.length - 1);
  });

  it('buildCandles uses real OHLC + volumes for body/wick/volume geometry', () => {
    const bars: OhlcBar[] = [
      { t: 1, o: 10, h: 12, l: 9, c: 11 }, // up candle
      { t: 2, o: 11, h: 13, l: 10, c: 10 }, // down candle
      { t: 3, o: 10, h: 20, l: 8, c: 18 }, // up, sets global high/low
    ];
    const volumes = [100, 50, 200];
    const candles = buildCandles(bars, volumes);

    expect(candles).toHaveLength(bars.length);
    expect(candles[0].up).toBe(true);
    expect(candles[1].up).toBe(false);

    // Real OHLC echoed (no jitter): h/l/o/c equal the input bar.
    expect(candles[0].o).toBe(10);
    expect(candles[0].c).toBe(11);
    expect(candles[0].h).toBe(12);
    expect(candles[0].l).toBe(9);
    expect(candles[2].h).toBe(20);
    expect(candles[2].l).toBe(8);

    // y-scale spans global low(8)..high(20): the global-high bar's wick top sits at the top padding (y=8).
    expect(+candles[2].wTop).toBeCloseTo(8, 1);
    // the global-low bar's wick bottom sits at the bottom padding (PH - p = 140).
    expect(+candles[2].wBot).toBeCloseTo(140, 1);

    // Volume normalized to max(volumes)=200: tallest bar uses the full VH-2 height.
    const heights = candles.map((c) => +c.vh);
    expect(heights[2]).toBeGreaterThanOrEqual(heights[0]);
    expect(heights[2]).toBeGreaterThanOrEqual(heights[1]);
    // bar with volume 0 input still clamps to >= 0.8; here all positive, so proportional.
    expect(heights[1]).toBeCloseTo((50 / 200) * 28, 0); // (VH-2)=28
  });
});
