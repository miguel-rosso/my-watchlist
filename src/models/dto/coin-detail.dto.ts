/**
 * Raw subset of GET /coins/{id} (CoinGecko). Only the fields the app maps.
 * snake_case as returned. Mapped to domain CoinDetail in
 * services/market/providers/coingecko-api.ts (getDetail).
 */
export interface CoinDetailDTO {
  description: { en: string };
  categories: string[];
}
