/**
 * Raw shape of GET /coins/{id}/ohlc — an array of [timestamp, open, high,
 * low, close] tuples. Mapped to domain OhlcBar[] in
 * services/market/providers/coingecko-api.ts (mapOhlc).
 */
export type CoinOhlcDTO = number[][];
