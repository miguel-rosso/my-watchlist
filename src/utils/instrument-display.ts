/**
 * View-shaped display builders — assemble the presentation models the detail/search screens render
 * (stats grid rows, heatmap tiles). Kept apart from the leaf formatters in format.ts.
 */
import type { DecoratedInstrument, Instrument } from '@/models/domain/instrument';
import { CHART_NEG, CHART_NEG_RGB, CHART_POS, CHART_POS_RGB } from '@/theme/tokens';
import { changePct, fmtBig, fmtNum, fmtPct, monogram, volumeFor } from './format';

/** Decorate ids → rows in their given order, dropping unknown ids; `isFav` flags each row. */
export function decorateRows(
  ids: string[],
  instruments: Instrument[],
  isFav: (id: string) => boolean,
): DecoratedInstrument[] {
  const byId = new Map(instruments.map((x) => [x.id, x]));
  return ids
    .map((id) => byId.get(id))
    .filter((x): x is Instrument => Boolean(x))
    .map((x) => {
      const chg = changePct(x);
      return { ...x, chg, up: chg >= 0, isFav: isFav(x.id) };
    });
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
