import { resolveMarketApi } from '@/services/market/resolve-api';

// Layer: service (api resolver). The app REQUIRES a CoinGecko key — there is NO mock fallback in the
// production path. We control both key sources: the env var here, and `extra.coingeckoApiKey` via the
// expo-constants mock below (empty, so only the env var decides).
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { extra: {} } } }));

describe('resolveMarketApi', () => {
  const ORIGINAL = process.env.EXPO_PUBLIC_COINGECKO_API_KEY;

  afterEach(() => {
    if (ORIGINAL === undefined) delete process.env.EXPO_PUBLIC_COINGECKO_API_KEY;
    else process.env.EXPO_PUBLIC_COINGECKO_API_KEY = ORIGINAL;
  });

  it('throws when no API key is configured (no silent mock fallback)', () => {
    delete process.env.EXPO_PUBLIC_COINGECKO_API_KEY;
    expect(() => resolveMarketApi()).toThrow(/API key/i);
  });

  it('treats a blank/whitespace-only key as missing', () => {
    process.env.EXPO_PUBLIC_COINGECKO_API_KEY = '   ';
    expect(() => resolveMarketApi()).toThrow(/API key/i);
  });

  it('returns a live MarketApi when a key is present', () => {
    process.env.EXPO_PUBLIC_COINGECKO_API_KEY = 'demo-key';
    const api = resolveMarketApi();
    expect(typeof api.getMarkets).toBe('function');
    expect(typeof api.subscribe).toBe('function');
  });
});
