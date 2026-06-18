// Zustand in a nutshell: one global state box created once with `create()`, returning a `useStore` hook that
// any component reads from or calls actions on. Built from SLICEs (one per area: session/watchlist/...), each
// owning its own data + actions, all combined below. Two MIDDLEWAREs wrap it: `devtools` (inspect changes in
// Redux DevTools, dev only) and `persist` (save part of the state to the phone so it survives a restart).
// Inside each action, `set(...)` writes state and `get()` reads it (see the slices).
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
import { DEFAULT_FAVORITE_IDS, DEFAULT_WATCHLIST_IDS } from '@/state/defaults';
import { persistStorage } from './storage';
import type { RootState } from './types';

// Picks what `persist` saves to disk (it saves only what this returns, not the whole state).
// NEVER actions (non-serializable) nor transient state (instruments, overlays, toast) — those are refetched.
// `session.screen` IS persisted so the session survives a restart; `hydrated` is NOT (starts false, the
// middleware flips it once rehydration finishes). Exported (not closures) so they can be tested.
export const partialize = (s: RootState) => ({
  session: { screen: s.session.screen },
  watchlist: { ids: s.watchlist.ids, sort: s.watchlist.sort, sortDir: s.watchlist.sortDir, seeded: s.watchlist.seeded },
  favorites: { ids: s.favorites.ids },
  alerts: { items: s.alerts.items },
  settings: { theme: s.settings.theme, lang: s.settings.lang },
});

// Merges disk state into fresh state on startup. persist's default merge is shallow at the top level: it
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

// Schema migration: bumping `version` (below) makes persist call this with the old saved data to fix it up
// (like a DB migration). v1 seeded ad-hoc slugs (btc/nvda/eurusd) that don't exist in CoinGecko. On any upgrade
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

// The store: `useStore` is the hook components/hooks consume. We combine every slice with
// `...createXxxSlice(...a)` (the `...a` forwards `set`/`get` to each). The options below configure `persist`.
// The double `()` in `create<RootState>()(...)` is mandatory in Zustand v5 + TS (else middleware types are
// lost). Middlewares outermost to innermost: devtools → persist → slice creators.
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
        name: 'mywatchlist-store', // key it's saved under in AsyncStorage
        storage: persistStorage, // the "disk" it saves to (see storage.ts)
        version: 2, // bump to trigger migrate() when the state shape changes
        partialize, // what to save
        merge: mergePersisted, // how saved + fresh state are merged on startup
        migrate, // how old-version data is upgraded
        // Runs once persist finishes reading disk on startup ("waking up" the app):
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
