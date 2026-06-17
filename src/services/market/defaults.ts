/**
 * Seed identity for a fresh install: which CoinGecko coins populate the watchlist and which start favorited.
 * Used by the watchlist/favorites slice initial state and by store.ts#migrate on a persist version bump.
 */
export const DEFAULT_WATCHLIST_IDS = [
  'bitcoin',
  'ethereum',
  'solana',
  'ripple',
  'cardano',
  'dogecoin',
  'binancecoin',
  'avalanche-2',
  'chainlink',
  'polkadot',
  'tron',
  'litecoin',
];

export const DEFAULT_FAVORITE_IDS: string[] = ['bitcoin', 'ethereum'];
