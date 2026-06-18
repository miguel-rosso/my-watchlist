/**
 * Raw shape of GET /search (CoinGecko). Only the `coins` array is consumed.
 * Mapped to domain SearchResult[] in services/market/providers/coingecko-api.ts (search).
 */
export interface CoinSearchDTO {
  coins: {
    id: string;
    name: string;
    symbol: string;
    market_cap_rank: number | null;
    thumb: string;
    large: string;
  }[];
}
