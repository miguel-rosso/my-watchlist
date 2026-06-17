import { DEFAULT_FAVORITE_IDS, DEFAULT_WATCHLIST_IDS } from '@/services/market/defaults';

describe('market defaults', () => {
  it('watchlist defaults are non-empty and unique', () => {
    expect(DEFAULT_WATCHLIST_IDS.length).toBeGreaterThan(0);
    expect(new Set(DEFAULT_WATCHLIST_IDS).size).toBe(DEFAULT_WATCHLIST_IDS.length);
  });

  it('favorite defaults are non-empty and unique', () => {
    expect(DEFAULT_FAVORITE_IDS.length).toBeGreaterThan(0);
    expect(new Set(DEFAULT_FAVORITE_IDS).size).toBe(DEFAULT_FAVORITE_IDS.length);
  });
});
