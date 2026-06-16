/**
 * Domain model for a financial instrument. Stable, camelCase, app-internal — the
 * type that travels through state/, viewmodels/ and views/. A real backend would
 * map its DTO into this in the services layer (see services/market/market-api.ts).
 */

export type InstrumentType = 'crypto' | 'stock' | 'forex' | 'commodity' | 'index';
export type Range = '1D' | '1W' | '1M' | '1Y';

export interface Instrument {
  id: string;
  name: string;
  symbol: string;
  type: InstrumentType;
  price: number;
  /** Yesterday's reference price, for % change. */
  base: number;
  /** Decimal places for display. */
  dp: number;
  /** Last 24 samples of the 1D series (the row sparkline). */
  spark: number[];
  history: Record<Range, number[]>;
}

/** A watchlist/search row decorated with derived display fields. */
export interface DecoratedInstrument extends Instrument {
  chg: number;
  up: boolean;
  isFav: boolean;
  flash?: 'up' | 'down';
}
