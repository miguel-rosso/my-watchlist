/**
 * View-shaped display builders — assemble the presentation models the detail/search screens render
 * (stats grid rows, heatmap tiles). Kept apart from the leaf formatters in format.ts.
 */
import type { DecoratedInstrument, Instrument } from '@/models/domain/instrument';
import { CHART_NEG, CHART_NEG_RGB, CHART_POS, CHART_POS_RGB } from '@/theme/tokens';
import { changePct, fmtBig, fmtNum, fmtPct, monogram } from './format';

/** Derive the display fields (chg, up, isFav) onto an instrument. Single source for the row-decoration shape. */
export function decorate(x: Instrument, isFav = false): DecoratedInstrument {
  const chg = changePct(x);
  return { ...x, chg, up: chg >= 0, isFav };
}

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
    .map((x) => decorate(x, isFav(x.id)));
}

/** Detail "Stats" grid rows for a crypto asset. `labels` keyed by
 *  rank/marketCap/volume/high24h/low24h/ath/supply. Rank is skipped when unknown (API null → 0). */
export function statRows(x: Instrument, labels: Record<string, string>) {
  return [
    // Market-cap rank is the #1 crypto-native signal; skip the '#0' sentinel for unranked coins.
    ...(x.marketCapRank > 0 ? [{ l: labels.rank, v: `#${x.marketCapRank}` }] : []),
    { l: labels.marketCap, v: fmtBig(x.marketCap) },
    { l: labels.volume, v: fmtBig(x.volume24h) },
    { l: labels.high24h, v: fmtNum(x.high24h, x.dp) },
    { l: labels.low24h, v: fmtNum(x.low24h, x.dp) },
    // ATH paired with its drawdown (negative when below peak) — the point of the stat.
    { l: labels.ath, v: `${fmtNum(x.ath, x.dp)} (${fmtPct(x.athChangePct)})` },
    // Supply needs the FULL base ticker (e.g. "19.70M BTC", "8.5B MATIC") — monogram clips to 4 chars.
    { l: labels.supply, v: `${fmtBig(x.circulatingSupply)} ${x.symbol.split('/')[0]}` },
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
  const dec = items.map((x) => decorate(x)).sort((a, b) => b.chg - a.chg);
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
