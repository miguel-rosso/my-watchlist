/**
 * Raw shape of one row from GET /coins/markets (CoinGecko). snake_case +
 * nullables as the API returns them. Only the fields the app maps are declared.
 * Mapped to domain Instrument in services/market/providers/coingecko-api.ts.
 */
export interface CoinMarketDTO {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  total_volume: number | null;
  high_24h: number | null;
  low_24h: number | null;
  price_change_percentage_24h: number | null;
  circulating_supply: number | null;
  ath: number | null;
  ath_change_percentage: number | null;
  // present only when called with sparkline=true
  sparkline_in_7d?: { price: number[] };
}
