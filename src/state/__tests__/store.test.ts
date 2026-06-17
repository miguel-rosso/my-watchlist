import { DEFAULT_FAVORITE_IDS, DEFAULT_WATCHLIST_IDS } from '@/services/market/defaults';
import { mergePersisted, migrate, partialize, useStore } from '@/state/store';
import type { RootState } from '@/state/types';

// Session persistence lives in two pure functions (partialize / mergePersisted).
// We test them in isolation to pin the contract: `screen` persists, `hydrated` does not.
const base = () => useStore.getState() as RootState;

describe('store — session persistence', () => {
  it('partialize includes session.screen but NEVER hydrated', () => {
    const state = { ...base(), session: { screen: 'app', hydrated: true } } as RootState;
    const p = partialize(state);
    expect(p.session).toEqual({ screen: 'app' });
    expect('hydrated' in p.session).toBe(false);
  });

  it('merge restores screen and keeps hydrated false (middleware sets it)', () => {
    const current = { ...base(), session: { screen: 'login', hydrated: false } } as RootState;
    const merged = mergePersisted({ session: { screen: 'app' } }, current);
    expect(merged.session).toEqual({ screen: 'app', hydrated: false });
  });

  it('merge tolerates old storage without a session key (default login stays)', () => {
    const current = { ...base(), session: { screen: 'login', hydrated: false } } as RootState;
    const merged = mergePersisted({ favorites: { ids: ['btc'] } }, current);
    expect(merged.session).toEqual({ screen: 'login', hydrated: false });
    expect(merged.favorites.ids).toEqual(['btc']);
  });
});

describe('store — migrate (v1 slugs -> CoinGecko defaults)', () => {
  it('resets watchlist.ids and favorites.ids to the CoinGecko defaults on upgrade', () => {
    const old = {
      watchlist: { ids: ['nvda', 'btc', 'eurusd'], sort: 'change', sortDir: 'desc' },
      favorites: { ids: ['btc', 'nvda', 'eurusd'] },
      settings: { theme: 'dark', lang: 'en' },
    };
    const out = migrate(old, 1) as typeof old;
    expect(out.watchlist.ids).toEqual(DEFAULT_WATCHLIST_IDS);
    expect(out.favorites.ids).toEqual(DEFAULT_FAVORITE_IDS);
  });

  it('keeps other persisted fields (sort, theme) intact across the upgrade', () => {
    const old = {
      watchlist: { ids: ['btc'], sort: 'price', sortDir: 'asc' },
      favorites: { ids: ['btc'] },
      settings: { theme: 'light', lang: 'es' },
    };
    const out = migrate(old, 1) as typeof old;
    expect(out.watchlist.sort).toBe('price');
    expect(out.watchlist.sortDir).toBe('asc');
    expect(out.settings).toEqual({ theme: 'light', lang: 'es' });
  });

  it('tolerates empty/undefined persisted (returns defaults without throwing)', () => {
    const out = migrate(undefined, 1) as { watchlist: { ids: string[] }; favorites: { ids: string[] } };
    expect(out.watchlist.ids).toEqual(DEFAULT_WATCHLIST_IDS);
    expect(out.favorites.ids).toEqual(DEFAULT_FAVORITE_IDS);
  });
});
