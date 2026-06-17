import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

import { applyTheme } from '@/theme/apply-theme';
import { createAlertsSlice } from './slices/alerts.slice';
import { createFavoritesSlice } from './slices/favorites.slice';
import { createMarketSlice } from './slices/market.slice';
import { createRootSlice } from './slices/root.slice';
import { createSessionSlice } from './slices/session.slice';
import { createSettingsSlice } from './slices/settings.slice';
import { createUiSlice } from './slices/ui.slice';
import { createWatchlistSlice } from './slices/watchlist.slice';
import { DEFAULT_FAVORITE_IDS, DEFAULT_WATCHLIST_IDS } from '@/services/market/defaults';
import { persistStorage } from './storage';
import type { RootState } from './types';

// What to persist. NEVER actions (non-serializable) nor transient state (instruments, overlays, toast).
// `session.screen` IS persisted so the session survives a restart; `hydrated` is NOT (starts false, the
// middleware flips it once rehydration finishes). Exported (not closures) so they can be tested.
export const partialize = (s: RootState) => ({
  session: { screen: s.session.screen },
  watchlist: { ids: s.watchlist.ids, sort: s.watchlist.sort, sortDir: s.watchlist.sortDir, seeded: s.watchlist.seeded },
  favorites: { ids: s.favorites.ids },
  alerts: { items: s.alerts.items },
  settings: { theme: s.settings.theme, lang: s.settings.lang },
});

// persist's default merge is shallow at the top level: it replaces each slice's whole object and loses the
// non-persisted fields. We merge slice by slice. `session` takes `screen` from persisted, keeps fresh `hydrated`.
export const mergePersisted = (persisted: unknown, current: RootState): RootState => {
  const p = (persisted ?? {}) as Partial<RootState>;
  return {
    ...current,
    session: { ...current.session, ...p.session },
    watchlist: { ...current.watchlist, ...p.watchlist },
    favorites: { ...current.favorites, ...p.favorites },
    alerts: { ...current.alerts, ...p.alerts },
    settings: { ...current.settings, ...p.settings },
  };
};

// Schema migration. v1 seeded ad-hoc slugs (btc/nvda/eurusd) that don't exist in CoinGecko. On any upgrade
// from < v2 we drop them back to the CoinGecko default ids; sort/theme/lang/alerts/session survive. `seeded`
// stays falsy, so the first authenticated load re-seeds the watchlist with current gainers (the green seed) —
// these defaults are the offline fallback. Persisted may be undefined for a corrupt or empty store.
export const migrate = (persisted: unknown, _version: number): RootState => {
  const p = (persisted ?? {}) as Partial<RootState>;
  return {
    ...p,
    watchlist: { ...p.watchlist, ids: DEFAULT_WATCHLIST_IDS },
    favorites: { ...p.favorites, ids: DEFAULT_FAVORITE_IDS },
  } as RootState;
};

// Global store combining all slices. The double `()` in `create<RootState>()(...)` is mandatory in Zustand v5
// + TS. Middlewares outermost to innermost: devtools → persist → slice creators.
export const useStore = create<RootState>()(
  devtools(
    persist(
      (...a) => ({
        ...createRootSlice(...a),
        ...createSessionSlice(...a),
        ...createMarketSlice(...a),
        ...createWatchlistSlice(...a),
        ...createFavoritesSlice(...a),
        ...createAlertsSlice(...a),
        ...createUiSlice(...a),
        ...createSettingsSlice(...a),
      }),
      {
        name: 'mywatchlist-store',
        storage: persistStorage,
        version: 2,
        partialize,
        merge: mergePersisted,
        migrate,
        // After rehydrating: apply persisted theme, release the splash, and if the session was authenticated
        // reload the feed (not persisted; login() does this on sign-in).
        onRehydrateStorage: () => (state) => {
          if (!state) return;
          applyTheme(state.settings.theme);
          state.sessionActions.setHydrated();
          if (state.session.screen === 'app') state.marketActions.loadData();
        },
      },
    ),
    { name: 'MyWatchlistStore', enabled: __DEV__ },
  ),
);
