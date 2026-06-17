/**
 * Raw shape of one row from GET /coins/markets (CoinGecko). snake_case +
 * nullables as the API returns them. Only the fields the app maps are declared.
 * Mapped to domain Instrument in services/market/coingecko-api.ts.
 */
export interface CoinMarketDTO {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number | null;
  total_volume: number;
  high_24h: number | null;
  low_24h: number | null;
  price_change_percentage_24h: number | null;
  circulating_supply: number;
  ath: number;
  ath_change_percentage: number;
  // present only when called with sparkline=true
  sparkline_in_7d?: { price: number[] };
}
