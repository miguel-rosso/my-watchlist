/** Formatters + derived helpers (from the prototype's renderVals). Pure (no RN/DOM) for cheap unit tests. */
import type { Instrument } from '@/models/domain/instrument';

/** Price formatted to the instrument's decimal places, grouped. */
export function fmtPrice(x: Pick<Instrument, 'price' | 'dp'>, locale = 'en-US') {
  return x.price.toLocaleString(locale, { minimumFractionDigits: x.dp, maximumFractionDigits: x.dp });
}

export function fmtNum(v: number, dp: number, locale = 'en-US') {
  return v.toLocaleString(locale, { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

/** % change vs base. Guards a non-finite/zero base (e.g. a -100% coin reconstructs base=Infinity → NaN). */
export function changePct(x: Pick<Instrument, 'price' | 'base'>) {
  if (!Number.isFinite(x.base) || x.base === 0) return 0;
  return ((x.price - x.base) / x.base) * 100;
}

export function fmtPct(pct: number) {
  return (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
}

/** Big number → 1.23T / 4.56B / 7.8M / 9.0K. Used for market cap, volume and circulating supply, so the
 *  Trillion tier matters: BTC's cap (~$2T) and meme supplies (SHIB ~589T) must not render as 4-digit billions. */
export function fmtBig(n: number) {
  if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n.toFixed(0);
}

/** Display decimal places by price magnitude: >=1 -> 2, >=0.01 -> 4, else adaptive up to 8dp for tiny prices
 *  (meme/microcaps like PEPE ~1e-6 would otherwise truncate to 0.000000). Aims for ~4 significant figs down to
 *  ~1e-6; below ~1e-8 the 8dp cap can no longer keep them (a dust-token concern, not the coins shown here). */
export function decimalsFor(price: number): number {
  if (!Number.isFinite(price)) return 2; // NaN/Infinity → safe dp (a NaN dp throws in toLocaleString)
  if (price >= 1) return 2;
  if (price >= 0.01) return 4;
  if (price <= 0) return 6; // guard log10(0)/negatives
  return Math.min(8, Math.max(6, 2 - Math.floor(Math.log10(price))));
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
    return changePct(xb) - changePct(xa);
  });
  if (dir === 'asc') out.reverse();
  return out;
}

