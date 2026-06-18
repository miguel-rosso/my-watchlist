import Constants from 'expo-constants';

import { createCoinGeckoApi } from './providers/coingecko-api';
import type { MarketApi } from './market-api';

// The app REQUIRES a CoinGecko API key — there is no offline/mock fallback in the production path.
// Key comes from EXPO_PUBLIC_COINGECKO_API_KEY (inlined at build time) with an expo-constants `extra`
// fallback for runtime config; a missing/blank key throws so the misconfiguration fails loud and early.
export function resolveMarketApi(): MarketApi {
  const fromEnv = process.env.EXPO_PUBLIC_COINGECKO_API_KEY;
  const fromExtra = (Constants.expoConfig?.extra as { coingeckoApiKey?: string } | undefined)?.coingeckoApiKey;
  const key = (fromEnv || fromExtra || '').trim();
  if (!key) {
    throw new Error(
      'Missing CoinGecko API key. Set EXPO_PUBLIC_COINGECKO_API_KEY (e.g. in a .env file) before ' +
        'building or starting the app. See the README → "Cómo funcionan los datos".',
    );
  }
  return createCoinGeckoApi(key);
}
