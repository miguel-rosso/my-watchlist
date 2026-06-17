/**
 * Domain model for a financial instrument (crypto-only). Stable, camelCase, app-internal — travels through
 * state/, viewmodels/ and views/. The services layer maps a CoinGecko DTO into this (see services/market/).
 */

export type CryptoCategory = 'layer1' | 'defi' | 'stablecoin' | 'meme' | 'exchange' | 'other';
export type Range = '1D' | '1W' | '1M' | '1Y';

/** Single source of truth for a Range → number-of-days mapping (CoinGecko `days` param, chart spans, etc.). */
export const RANGE_DAYS: Record<Range, number> = { '1D': 1, '1W': 7, '1M': 30, '1Y': 365 };

/** Raw OHLC bar straight from CoinGecko /ohlc (epoch ms + open/high/low/close). */
export interface OhlcBar {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
}

export interface Instrument {
  /** CoinGecko id, e.g. 'bitcoin'. */
  id: string;
  name: string;
  /** Display form, e.g. 'BTC/USD'. */
  symbol: string;
  category: CryptoCategory;
  price: number;
  /** Reference price for % change: price / (1 + chg24h/100). */
  base: number;
  /** Decimal places for display (decimalsFor(price)). */
  dp: number;
  /** 24 samples derived from sparkline_in_7d (the row sparkline). */
  spark: number[];
  marketCap: number;
  marketCapRank: number;
  volume24h: number;
  high24h: number;
  low24h: number;
  ath: number;
  /** ath_change_percentage — negative when below ATH. */
  athChangePct: number;
  circulatingSupply: number;
  /** CoinGecko image url. */
  logoUrl: string;
  /** Lazy: close series per range for the line chart. */
  history?: Partial<Record<Range, number[]>>;
  /** Lazy: epoch-ms timestamp per history point (parallel to `history`), for the real scrub date label. */
  historyTimes?: Partial<Record<Range, number[]>>;
  /** Lazy: raw OHLC per range for the candle chart. */
  candles?: Partial<Record<Range, OhlcBar[]>>;
  /** Lazy: per-range volume series for the candle volume bars. */
  volumes?: Partial<Record<Range, number[]>>;
  /** Lazy: 'about' copy. */
  description?: string;
}

/** A watchlist/search row decorated with derived display fields. */
export interface DecoratedInstrument extends Instrument {
  chg: number;
  up: boolean;
  isFav: boolean;
  flash?: 'up' | 'down';
}
