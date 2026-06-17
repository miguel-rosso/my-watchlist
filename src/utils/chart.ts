/**
 * Chart math — line area, candles, sparkline, scrub. Pure functions from the prototype (buildChart /
 * buildCandles / sparkP); feed the returned strings to react-native-svg <Polyline>/<Path>/<Rect>.
 * Chart green/red are FIXED (the chart area reads dark in both themes).
 */
import { RANGE_DAYS, type OhlcBar, type Range } from '@/models/domain/instrument';
import { CHART_NEG, CHART_NEG_RGB, CHART_POS, CHART_POS_RGB } from '@/theme/tokens';

/** Line chart over a 320×148 viewBox. */
export function buildChart(series: number[], up: boolean) {
  const W = 320;
  const H = 148;
  const p = 8;
  // Guard a degenerate series (empty/single point): Math.min(...[]) is Infinity and i/(n-1) is i/0 = NaN,
  // which poisons the path strings. Return neutral, finite geometry (renders nothing) like buildCandles does.
  if (series.length < 2) {
    const flatY = H - p;
    return { pts: '', area: '', lastX: p, lastY: flatY, color: up ? CHART_POS : CHART_NEG, W, H, X: () => p, Y: () => flatY };
  }
  const lo = Math.min(...series);
  const hi = Math.max(...series);
  const r = hi - lo || 1;
  const n = series.length;
  const X = (i: number) => (i / (n - 1)) * (W - 2 * p) + p;
  const Y = (v: number) => H - p - ((v - lo) / r) * (H - 2 * p);
  const pts = series.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const area =
    `M${X(0).toFixed(1)},${Y(series[0]).toFixed(1)} ` +
    series.map((v, i) => `L${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ') +
    ` L${X(n - 1).toFixed(1)},${H} L${X(0).toFixed(1)},${H} Z`;
  return {
    pts,
    area,
    lastX: +X(n - 1).toFixed(1),
    lastY: +Y(series[n - 1]).toFixed(1),
    color: up ? CHART_POS : CHART_NEG,
    W,
    H,
    X,
    Y,
  };
}

export interface Candle {
  up: boolean;
  o: number;
  c: number;
  h: number;
  l: number;
  wx: string;
  wTop: string;
  wBot: string; // wick line
  bx: string;
  byTop: string;
  byH: string;
  bw: string; // body rect
  vy: string;
  vh: string; // volume rect
  cy: string; // close Y (for the scrub crosshair dot)
  col: string;
  volCol: string;
}


/** Candlestick inverse: slot-centered layout `xc = p + (i+0.5)*slot` → candle index. */
export function scrubCandleIndex(x01: number, n: number): number {
  if (n <= 0) return 0;
  return Math.max(0, Math.min(n - 1, Math.floor(x01 * n)));
}

/** Candlesticks + volume bars over the same 320×148 chart area (volume strip below, viewBox to 186).
 *  Uses REAL OHLC bars and REAL per-bar volumes (normalized to the max). */
export function buildCandles(bars: OhlcBar[], volumes: number[]): Candle[] {
  if (bars.length === 0) return [];
  const W = 320;
  const PH = 148;
  const p = 8;
  const n = bars.length;
  const lo = Math.min(...bars.map((b) => b.l));
  const hi = Math.max(...bars.map((b) => b.h));
  const r = hi - lo || 1;
  const Y = (v: number) => PH - p - ((v - lo) / r) * (PH - 2 * p);
  const slot = (W - 2 * p) / n;
  const bw = Math.max(2, slot * 0.58);
  const VTOP = 156;
  const VH = 30;
  const maxVol = Math.max(1, ...volumes);
  const out: Candle[] = [];
  for (let i = 0; i < n; i++) {
    const b = bars[i];
    const up = b.c >= b.o;
    const mx = Math.max(b.o, b.c);
    const mn = Math.min(b.o, b.c);
    const xc = p + (i + 0.5) * slot;
    const vh = Math.max(0.8, (volumes[i] / maxVol) * (VH - 2));
    out.push({
      up,
      o: b.o,
      c: b.c,
      h: b.h,
      l: b.l,
      wx: xc.toFixed(2),
      wTop: Y(b.h).toFixed(2),
      wBot: Y(b.l).toFixed(2),
      bx: (xc - bw / 2).toFixed(2),
      bw: bw.toFixed(2),
      byTop: Y(mx).toFixed(2),
      byH: Math.max(0.8, Y(mn) - Y(mx)).toFixed(2),
      cy: Y(b.c).toFixed(2),
      col: up ? CHART_POS : CHART_NEG,
      volCol: up ? `rgba(${CHART_POS_RGB},0.45)` : `rgba(${CHART_NEG_RGB},0.45)`,
      vy: (VTOP + VH - 2 - vh).toFixed(2),
      vh: vh.toFixed(2),
    });
  }
  return out;
}

/** Row sparkline → w×h polyline points + end-dot Y. Returns empty pts when data is insufficient. */
export function sparkPoints(arr: number[], w = 46, h = 20) {
  if (arr.length < 2) return { pts: '', endY: h };
  const mn = Math.min(...arr);
  const mx = Math.max(...arr);
  const r = mx - mn || 1;
  const pts = arr
    .map((v, i) => `${((i / (arr.length - 1)) * w).toFixed(1)},${(h - ((v - mn) / r) * h).toFixed(1)}`)
    .join(' ');
  const endY = +(h - ((arr[arr.length - 1] - mn) / r) * h).toFixed(1);
  return { pts, endY };
}

/** x-position (0..1) of a scrub → series index. */
export function scrubIndex(x01: number, n: number) {
  return Math.max(0, Math.min(n - 1, Math.round(x01 * (n - 1))));
}

/**
 * Human label for a scrub point given range. Prefers the REAL timestamp of the point (timeMs, from
 * CoinGecko's market_chart/ohlc rows); falls back to reconstructing it from i/n over the range span when
 * no timestamp is available (e.g. a degenerate single-point series, or pre-timestamp cached data).
 */
export function scrubLabel(range: Range, i: number, n: number, locale = 'en-US', timeMs?: number) {
  let d: Date;
  if (Number.isFinite(timeMs)) {
    d = new Date(timeMs as number);
  } else {
    const now = new Date();
    const span = RANGE_DAYS[range];
    // Guard n<=1: (n-1) is 0 → 0/0 = NaN → Invalid Date. A single-point series labels as "now"/today.
    const daysAgo = n > 1 ? ((n - 1 - i) / (n - 1)) * span : 0;
    d = new Date(now.getTime() - daysAgo * 86400000);
  }
  if (range === '1D') return d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  if (range === '1Y') return d.toLocaleDateString(locale, { month: 'short', year: '2-digit' });
  return d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}
