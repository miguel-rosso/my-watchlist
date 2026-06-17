import { buildCandles, buildChart, scrubIndex, sparkPoints } from '@/utils/chart';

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

  it('buildCandles produces one candle per sample with coherent OHLC', () => {
    const candles = buildCandles(series);
    expect(candles).toHaveLength(series.length);
    candles.forEach((c) => {
      expect(c.h).toBeGreaterThanOrEqual(Math.max(c.o, c.c));
      expect(c.l).toBeLessThanOrEqual(Math.min(c.o, c.c));
    });
  });
});
