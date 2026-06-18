/**
 * Market data contract — the provider-agnostic seam to the backend. The live implementation is
 * createCoinGeckoApi (providers/coingecko-api.ts); a test/offline double (createMockApi) lives in
 * src/test-utils/mock-market-api.ts and is injected into the market slice via __setMarketApi.
 */
import type { CryptoCategory, Instrument, OhlcBar, Range } from '@/models/domain/instrument';

/**
 * Thrown by an implementation when the provider rate-limits (HTTP 429) so the slice can back off
 * instead of hammering. Provider-agnostic on purpose: it belongs to the contract, not to CoinGecko —
 * any future provider's adapter throws the same type and the slice keeps cataloguing it the same way.
 * retryAfterMs is the server's Retry-After (ms) when present.
 */
export class RateLimitError extends Error {
  constructor(public retryAfterMs?: number) {
    super('Rate limited');
    this.name = 'RateLimitError';
  }
}

export interface SearchResult {
  id: string;
  name: string;
  symbol: string;
  rank: number | null;
  thumb: string;
}

export interface HistorySeries {
  closes: number[];
  volumes: number[];
  /** Epoch-ms timestamp per close (parallel to `closes`) — CoinGecko's real market_chart x-values. */
  times: number[];
}

export interface CoinDetail {
  description: string;
  category: CryptoCategory;
}

export interface MarketApi {
  // ids=watchlist/hydrate; category=browse; neither + perPage = All (top by market cap).
  // `category` is a DOMAIN category key ('layer1'|'defi'|...), NOT a provider slug — each adapter maps
  // it to its own vocabulary. sparkline defaults true; the price-only poll passes false to drop the 7d array.
  getMarkets(opts: { ids?: string[]; category?: string; perPage?: number; sparkline?: boolean }): Promise<Instrument[]>;
  search(query: string): Promise<SearchResult[]>;
  getCandles(id: string, range: Range): Promise<OhlcBar[]>;
  getHistory(id: string, range: Range): Promise<HistorySeries>;
  getDetail(id: string): Promise<CoinDetail>;
  subscribe(onTick: () => void): () => void; // provider-driven tick (live POLL_MS=30s, mock 5s)
}
