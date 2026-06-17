/**
 * Chart math — line area, candles, sparkline, scrub. Pure functions from the prototype (buildChart /
 * buildCandles / sparkP); feed the returned strings to react-native-svg <Polyline>/<Path>/<Rect>.
 * Chart green/red are FIXED (the chart area reads dark in both themes).
 */
import type { Range } from '@/models/domain/instrument';
import { CHART_NEG, CHART_NEG_RGB, CHART_POS, CHART_POS_RGB } from '@/theme/tokens';

/** Line chart over a 320×148 viewBox. */
export function buildChart(series: number[], up: boolean) {
  const W = 320;
  const H = 148;
  const p = 8;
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

// Seeded LCG (9301/49297/233280) → deterministic candle wick jitter + volume bars.
const makeLcg = (seed: number) => () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

/** Candlesticks + volume bars over the same 320×148 chart area (viewBox to 186). */
export function buildCandles(series: number[]): Candle[] {
  const W = 320;
  const PH = 148;
  const p = 8;
  const lo = Math.min(...series);
  const hi = Math.max(...series);
  const r = hi - lo || 1;
  const n = series.length;
  const Y = (v: number) => PH - p - ((v - lo) / r) * (PH - 2 * p);
  const slot = (W - 2 * p) / n;
  const bw = Math.max(2, slot * 0.58);
  const rr = makeLcg(73);
  const VTOP = 156;
  const VH = 30;
  const out: Candle[] = [];
  for (let i = 0; i < n; i++) {
    const c = series[i];
    const o = i === 0 ? series[0] : series[i - 1];
    const up = c >= o;
    const mx = Math.max(o, c);
    const mn = Math.min(o, c);
    const high = mx * (1 + rr() * 0.004 + 0.001);
    const low = mn * (1 - rr() * 0.004 - 0.001);
    const xc = p + (i + 0.5) * slot;
    out.push({
      up,
      o,
      c,
      h: high,
      l: low,
      wx: xc.toFixed(2),
      wTop: Y(high).toFixed(2),
      wBot: Y(low).toFixed(2),
      bx: (xc - bw / 2).toFixed(2),
      bw: bw.toFixed(2),
      byTop: Y(mx).toFixed(2),
      byH: Math.max(0.8, Y(mn) - Y(mx)).toFixed(2),
      cy: Y(c).toFixed(2),
      col: up ? CHART_POS : CHART_NEG,
      volCol: up ? `rgba(${CHART_POS_RGB},0.45)` : `rgba(${CHART_NEG_RGB},0.45)`,
      vy: '0',
      vh: '0',
    });
  }
  // volume bar geometry (kept faithful to the prototype's second pass)
  let mv2 = 0;
  const vols = series.map((c, i) => {
    const o = i === 0 ? series[0] : series[i - 1];
    const r2 = makeLcg(73 + i);
    const v = Math.abs(c - o) * (0.5 + r2()) + (0.3 + r2());
    if (v > mv2) mv2 = v;
    return v;
  });
  mv2 = mv2 || 1;
  out.forEach((d, i) => {
    const h = (vols[i] / mv2) * (VH - 2);
    d.vh = Math.max(0.8, h).toFixed(2);
    d.vy = (VTOP + VH - 2 - h).toFixed(2);
  });
  return out;
}

/** Row sparkline → w×h polyline points + end-dot Y. */
export function sparkPoints(arr: number[], w = 46, h = 20) {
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

/** Human label for a scrub point given range. */
export function scrubLabel(range: Range, i: number, n: number, locale = 'en-US') {
  const now = new Date();
  const span = ({ '1D': 1, '1W': 7, '1M': 30, '1Y': 365 } as const)[range] || 7;
  const daysAgo = ((n - 1 - i) / (n - 1)) * span;
  const d = new Date(now.getTime() - daysAgo * 86400000);
  if (range === '1D') return d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  if (range === '1Y') return d.toLocaleDateString(locale, { month: 'short', year: '2-digit' });
  return d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}
