import Constants from 'expo-constants';

import { createCoinGeckoApi } from './coingecko-api';
import { createMockApi, type MarketApi } from './market-api';

// With a non-empty EXPO_PUBLIC_COINGECKO_API_KEY → live CoinGecko; absent or blank → bundled mock feed
// (app always works out-of-the-box; set the key for live data). Key comes from EXPO_PUBLIC_* env var
// (inlined at build time) with an expo-constants `extra` fallback for runtime config.
export function resolveMarketApi(): MarketApi {
  const fromEnv = process.env.EXPO_PUBLIC_COINGECKO_API_KEY;
  const fromExtra = (Constants.expoConfig?.extra as { coingeckoApiKey?: string } | undefined)?.coingeckoApiKey;
  const key = (fromEnv || fromExtra || '').trim();
  return key ? createCoinGeckoApi(key) : createMockApi();
}

export { createMockApi };
