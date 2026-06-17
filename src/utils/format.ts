/**
 * Formatters + derived helpers — ported from the prototype's renderVals(). Pure
 * functions (no RN, no DOM) so they unit-test cheaply.
 */
import type { Instrument, InstrumentType } from '@/models/domain/instrument';
import { CHART_NEG, CHART_NEG_RGB, CHART_POS, CHART_POS_RGB } from '@/theme/tokens';

/** Price formatted to the instrument's decimal places, grouped. */
export function fmtPrice(x: Pick<Instrument, 'price' | 'dp'>, locale = 'en-US') {
  return x.price.toLocaleString(locale, { minimumFractionDigits: x.dp, maximumFractionDigits: x.dp });
}

export function fmtNum(v: number, dp: number, locale = 'en-US') {
  return v.toLocaleString(locale, { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

/** % change vs base. */
export function changePct(x: Pick<Instrument, 'price' | 'base'>) {
  return ((x.price - x.base) / x.base) * 100;
}

export function fmtPct(pct: number) {
  return (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
}

/** Big number → 1.23B / 4.56M / 7.8K. Used for Volume. */
export function fmtBig(n: number) {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n.toFixed(0);
}

/** Volume multiplier per type (prototype heuristic). */
export function volumeFor(x: Instrument) {
  const mul = x.type === 'crypto' ? 42000 : x.type === 'stock' ? 68000 : x.type === 'forex' ? 9200000 : 120000;
  return x.price * mul;
}

/** 2–4 char monogram for the avatar (strips the /quote side of a pair). */
export function monogram(x: Pick<Instrument, 'symbol'>) {
  return (x.symbol.indexOf('/') >= 0 ? x.symbol.split('/')[0] : x.symbol).slice(0, 4);
}

/** Time-of-day greeting key. Map to i18n. */
export function greetingKey(d = new Date()): 'morning' | 'afternoon' | 'evening' {
  const h = d.getHours();
  return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
}

export function dateLine(locale = 'en-US', d = new Date()) {
  return d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Detail "Stats" grid rows. `labels` keyed by open/dayHigh/dayLow/wHigh/wLow/volume. */
export function statRows(x: Instrument, labels: Record<string, string>) {
  const d1 = x.history['1D'];
  const y1 = x.history['1Y'];
  const f = (v: number) => fmtNum(v, x.dp);
  return [
    { l: labels.open, v: f(x.base) },
    { l: labels.dayHigh, v: f(Math.max(...d1)) },
    { l: labels.dayLow, v: f(Math.min(...d1)) },
    { l: labels.wHigh, v: f(Math.max(...y1)) },
    { l: labels.wLow, v: f(Math.min(...y1)) },
    { l: labels.volume, v: fmtBig(volumeFor(x)) },
  ];
}

/** Sort instrument ids by a field; `dir` flips the order like the prototype. */
export function sortIds(
  ids: string[],
  byId: (id: string) => Instrument | undefined,
  field: 'change' | 'price' | 'name',
  dir: 'asc' | 'desc',
) {
  const out = ids.slice();
  out.sort((a, b) => {
    const xa = byId(a);
    const xb = byId(b);
    if (!xa || !xb) return 0;
    if (field === 'name') return xa.name.localeCompare(xb.name);
    if (field === 'price') return xb.price - xa.price;
    const ca = (xa.price - xa.base) / xa.base;
    const cb = (xb.price - xb.base) / xb.base;
    return cb - ca;
  });
  if (dir === 'asc') out.reverse();
  return out;
}

export interface HeatTile {
  id: string;
  mono: string;
  chgFmt: string;
  bg: string;
  fg: string;
  /** When set, overrides colors.text2 for the sub label (light text on hot tiles). */
  sub?: string;
  span: number;
}

/** Heatmap tile model (search → map view). Top-2 movers span 2 columns. */
export function buildHeatmap(items: Instrument[]): HeatTile[] {
  const dec = items
    .map((x) => ({ ...x, chg: changePct(x), up: changePct(x) >= 0 }))
    .sort((a, b) => b.chg - a.chg);
  const max = Math.max(2.5, ...dec.map((h) => Math.abs(h.chg)));
  const count = dec.length;
  return dec.map((h, i) => {
    const mag = Math.min(1, Math.abs(h.chg) / max);
    const a = (0.12 + mag * 0.8).toFixed(3);
    const rgb = h.up ? CHART_POS_RGB : CHART_NEG_RGB;
    const span = i < 2 && count >= 8 ? 2 : 1;
    return {
      id: h.id,
      mono: monogram(h),
      chgFmt: fmtPct(h.chg),
      bg: `rgba(${rgb},${a})`,
      fg: mag > 0.45 ? '#ffffff' : h.up ? CHART_POS : CHART_NEG,
      sub: mag > 0.45 ? 'rgba(255,255,255,0.78)' : undefined,
      span,
    };
  });
}

export type { InstrumentType };
