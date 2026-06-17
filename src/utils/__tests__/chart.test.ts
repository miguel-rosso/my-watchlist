import { buildCandles, buildChart, scrubCandleIndex, scrubIndex, scrubLabel, sparkPoints } from '@/utils/chart';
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

  it('buildChart returns neutral finite geometry for an empty or single-point series', () => {
    for (const degenerate of [[], [42]]) {
      const c = buildChart(degenerate, true);
      expect(c.pts).toBe('');
      expect(c.area).toBe('');
      expect(Number.isFinite(c.lastX)).toBe(true);
      expect(Number.isFinite(c.lastY)).toBe(true);
    }
  });

  it('scrubLabel does not emit Invalid Date for a single-point series (n=1)', () => {
    const label = scrubLabel('1W', 0, 1);
    expect(label).not.toBe('Invalid Date');
    expect(label.length).toBeGreaterThan(0);
  });

  it('scrubLabel uses the real timestamp when given (ignores the i/n reconstruction)', () => {
    // 12:00 UTC keeps the month stable across any runner timezone (UTC-12..+14).
    const jan = Date.UTC(2026, 0, 15, 12, 0);
    const mar = Date.UTC(2026, 2, 20, 12, 0);
    // i/n are deliberately the same; only the real timestamp differs → labels must differ.
    const a = scrubLabel('1M', 0, 10, 'en-US', jan);
    const b = scrubLabel('1M', 0, 10, 'en-US', mar);
    expect(a).toContain('Jan');
    expect(b).toContain('Mar');
    expect(a).not.toBe(b);
  });

  it('scrubLabel falls back to the index reconstruction when no timestamp is given', () => {
    // Non-finite timeMs must not poison the date (no "Invalid Date").
    const label = scrubLabel('1Y', 3, 12, 'en-US', undefined);
    expect(label).not.toBe('Invalid Date');
    expect(label.length).toBeGreaterThan(0);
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

  describe('scrubCandleIndex', () => {
    it('f=0 returns 0', () => {
      expect(scrubCandleIndex(0, 4)).toBe(0);
    });

    it('f just under 1 returns n-1', () => {
      expect(scrubCandleIndex(0.9999, 4)).toBe(3);
    });

    it('midpoints land in the expected bucket (n=4)', () => {
      expect(scrubCandleIndex(0.2, 4)).toBe(0);
      expect(scrubCandleIndex(0.3, 4)).toBe(1);
      expect(scrubCandleIndex(0.6, 4)).toBe(2);
      expect(scrubCandleIndex(0.9, 4)).toBe(3);
    });

    it('n<=0 returns 0', () => {
      expect(scrubCandleIndex(0.5, 0)).toBe(0);
      expect(scrubCandleIndex(0.5, -1)).toBe(0);
    });

    it('round-trip: candle center fraction returns original index', () => {
      // slot-centered: xc = p + (i+0.5)*slot, where slot=(W-2p)/n, W=320, p=8
      const W = 320;
      const p = 8;
      const n = 6;
      const slot = (W - 2 * p) / n;
      for (let i = 0; i < n; i++) {
        const xc = p + (i + 0.5) * slot;
        // x01 is (xc - p) / (W - 2p) — the normalised inner-range fraction
        const x01 = (xc - p) / (W - 2 * p);
        expect(scrubCandleIndex(x01, n)).toBe(i);
      }
    });
  });

  it('buildCandles([], []) returns [] without NaN geometry', () => {
    const result = buildCandles([], []);
    expect(result).toEqual([]);
  });

  describe('sparkPoints edge cases', () => {
    it('empty array returns no NaN in pts', () => {
      const { pts, endY } = sparkPoints([]);
      expect(pts).toBe('');
      expect(Number.isFinite(endY)).toBe(true);
      expect(pts).not.toContain('NaN');
    });

    it('single-element array returns no NaN in pts', () => {
      const { pts, endY } = sparkPoints([5]);
      expect(pts).toBe('');
      expect(Number.isFinite(endY)).toBe(true);
      expect(pts).not.toContain('NaN');
    });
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
