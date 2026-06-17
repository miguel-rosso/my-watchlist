import Constants from 'expo-constants';

import { createCoinGeckoApi } from './coingecko-api';
import { createMockApi, type MarketApi } from './market-api';

// Picks the live CoinGecko api when a demo key is configured, else the offline mock. The key comes from
// EXPO_PUBLIC_* env var (inlined at build time) with an expo-constants `extra` fallback for runtime config.
export function resolveMarketApi(): MarketApi {
  const fromEnv = process.env.EXPO_PUBLIC_COINGECKO_API_KEY;
  const fromExtra = (Constants.expoConfig?.extra as { coingeckoApiKey?: string } | undefined)?.coingeckoApiKey;
  const key = fromEnv || fromExtra;
  // No key → offline mock. Keyless CoinGecko (undefined arg) also works against the public tier (lower rate).
  return key !== undefined ? createCoinGeckoApi(key) : createMockApi();
}

export { createMockApi };
